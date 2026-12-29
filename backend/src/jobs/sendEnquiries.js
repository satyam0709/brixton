import { buildEnquiryNotificationEmail } from "../modules/mail/mailTemplates.js";
import { redactMailError } from "../modules/mail/redactMailError.js";

const MAX_BACKOFF_MS = 300000;

async function resolveCategoryName(contentService, categorySlug) {
  if (!contentService || !categorySlug) {
    return null;
  }
  try {
    return (await contentService.findVisibleCategoryBySlug(categorySlug))?.name || null;
  } catch {
    return null;
  }
}

export async function processDueEnquiryMailJobs({
  enquiryRepository,
  contentService = null,
  mailTransport,
  env,
  now = new Date(),
  batchSize = 10,
  onPermanentFailure = null,
  logger = null,
}) {
  const expiredLeases = await enquiryRepository.expireExhaustedLeases(
    now,
    env.mailMaxAttempts
  );

  let claimed = 0;
  let sent = 0;
  let retried = 0;
  let failed = 0;

  for (let index = 0; index < batchSize; index += 1) {
    const job = await enquiryRepository.claimNextDueMailJob({
      now,
      leaseDurationMs: env.mailLeaseMs,
      maxAttempts: env.mailMaxAttempts,
    });
    if (!job) {
      break;
    }

    claimed += 1;
    try {
      const categoryName = await resolveCategoryName(contentService, job.categorySlug);
      const emailPayload = buildEnquiryNotificationEmail(job, {
        mailFrom: env.mailFrom,
        enquiryTo: env.enquiryTo,
        categoryName,
      });
      const deliveryResult = await mailTransport.sendMail(emailPayload);
      await enquiryRepository.markMailJobSent(job.id, {
        providerMessageId: deliveryResult?.providerMessageId || null,
      });
      sent += 1;
    } catch (error) {
      const redactedError = redactMailError(error, {
        secrets: [env.smtpPass, env.smtpUser],
      });
      const attempts = job.mailJob?.attempts ?? 1;
      const delayMs = Math.min(
        env.mailRetryBaseMs * 2 ** Math.max(0, attempts - 1),
        MAX_BACKOFF_MS
      );
      const nextAttemptAt = new Date(now.getTime() + delayMs);
      const outcome = await enquiryRepository.markMailJobRetryOrFailed(job.id, {
        attempts,
        maxAttempts: env.mailMaxAttempts,
        nextAttemptAt,
        redactedError,
      });

      if (outcome.permanentFailure) {
        failed += 1;
        const alertPayload = {
          enquiryId: job.id,
          source: job.source,
          attempts,
          lastError: redactedError,
        };
        if (typeof onPermanentFailure === "function") {
          await Promise.resolve(onPermanentFailure(alertPayload)).catch(() => {});
        }
        logger?.error?.(
          `Enquiry mail permanently failed: ${JSON.stringify(alertPayload)}`
        );
      } else {
        retried += 1;
      }
    }
  }

  return {
    claimed,
    sent,
    retried,
    failed,
    expiredLeases,
  };
}

export function startEnquiryMailWorker({
  intervalMs = 5000,
  runBatch,
  logger = console,
}) {
  let stopped = false;
  let activeRun = null;
  let pendingTrigger = false;

  async function executeLoop() {
    do {
      pendingTrigger = false;
      try {
        await runBatch();
      } catch (error) {
        const message = redactMailError(error);
        logger?.error?.(`Enquiry mail worker tick failed: ${message}`);
      }
    } while (pendingTrigger && !stopped);
  }

  function trigger() {
    if (stopped) {
      return Promise.resolve();
    }
    if (activeRun) {
      pendingTrigger = true;
      return activeRun;
    }
    activeRun = executeLoop().finally(() => {
      activeRun = null;
    });
    return activeRun;
  }

  const timer = setInterval(() => {
    void trigger();
  }, intervalMs);

  if (typeof timer.unref === "function") {
    timer.unref();
  }

  async function stop() {
    stopped = true;
    clearInterval(timer);
    if (activeRun) {
      await activeRun;
    }
  }

  return {
    trigger,
    stop,
  };
}
