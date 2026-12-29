export function maskEmailForOperator(email) {
  if (typeof email !== "string" || !email.includes("@")) {
    return "<redacted>";
  }
  const [localPart, domainPart] = email.split("@");
  const visiblePrefix = localPart ? localPart.slice(0, 1) : "";
  return `${visiblePrefix}***@${domainPart}`;
}

export async function inspectFailedEnquiryJobs({
  enquiryRepository,
  includeRetrying = false,
  limit = 50,
}) {
  const jobs = await enquiryRepository.listFailedOrRetryingJobs({
    includeRetrying,
    limit,
  });

  const items = jobs.map((job) => ({
    id: job.id,
    source: job.source,
    senderHint: maskEmailForOperator(job.email),
    productId: job.productId,
    categorySlug: job.categorySlug,
    productNameSnapshot: job.productNameSnapshot,
    status: job.status,
    deliveryStatus: job.deliveryStatus,
    attempts: job.mailJob?.attempts ?? 0,
    mailState: job.mailJob?.state ?? "unknown",
    nextAttemptAt: job.mailJob?.nextAttemptAt ?? null,
    lastError: job.mailJob?.lastError ?? null,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }));

  return {
    count: items.length,
    includeRetrying: Boolean(includeRetrying),
    items,
  };
}

export async function requeueFailedEnquiryJob({
  enquiryRepository,
  enquiryId,
  now = new Date(),
}) {
  const updated = await enquiryRepository.requeueFailedJob(enquiryId, now);
  if (!updated) {
    return null;
  }
  return {
    id: updated.id,
    deliveryStatus: updated.deliveryStatus,
    mailState: updated.mailJob?.state ?? "pending",
    attempts: updated.mailJob?.attempts ?? 0,
    nextAttemptAt: updated.mailJob?.nextAttemptAt ?? null,
  };
}
