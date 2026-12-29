import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../../src/app.js";
import { AdminSessionModel } from "../../src/modules/auth/adminSession.model.js";
import { AdminUserModel } from "../../src/modules/auth/adminUser.model.js";
import { runAdminProvision } from "../../src/modules/auth/auth.provision.js";
import { createAuthRepository } from "../../src/modules/auth/auth.repository.js";
import { createCmsRepository } from "../../src/modules/cms/cms.repository.js";
import { runCmsSeed } from "../../src/modules/cms/cms.seed.js";
import { createMongoCatalogueStore } from "../../src/modules/cms/mongoCatalogueStore.js";
import { createEnquiryRepository } from "../../src/modules/enquiries/enquiry.repository.js";
import { startIsolatedTestDatabase } from "../helpers/testDb.js";

const APP_ORIGIN = "http://localhost:3000";

function makeStrongTestPassword() {
  return `${crypto.randomBytes(14).toString("base64url")}!9Qa`;
}

function makePngBuffer(width = 64, height = 64, seedByte = 0) {
  const buf = Buffer.alloc(48, seedByte);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8;
  buf[25] = 2;
  return buf;
}

function makeWebpVp8lBuffer(width = 64, height = 64) {
  const buf = Buffer.alloc(32, 0);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(24, 4);
  buf.write("WEBP", 8, "ascii");
  buf.write("VP8L", 12, "ascii");
  buf.writeUInt32LE(12, 16);
  buf[20] = 0x2f;
  const packed = ((height - 1) << 14) | (width - 1);
  buf.writeUInt32LE(packed >>> 0, 21);
  return buf;
}

async function withServer(application, run) {
  const server = await new Promise((resolve) => {
    const instance = application.listen(0, "127.0.0.1", () => resolve(instance));
  });
  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function loginAs(baseUrl, email, password) {
  const response = await fetch(`${baseUrl}/api/v1/admin/session`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: APP_ORIGIN,
      "X-CSRF-Intent": "admin-login",
    },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200);
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie);
  const cookiePair = setCookie.split(";")[0];
  const payload = await response.json();
  return {
    cookie: cookiePair,
    csrfToken: payload.data.csrfToken,
    user: payload.data.user,
  };
}

function authHeaders(session, extra = {}) {
  return {
    Cookie: session.cookie,
    "X-CSRF-Token": session.csrfToken,
    Origin: APP_ORIGIN,
    ...extra,
  };
}

function jsonHeaders(session) {
  return authHeaders(session, { "Content-Type": "application/json" });
}

describe("Phase 16 CMS editing, media protection, redirects, RBAC, and seed idempotency", () => {
  let testDb;
  let authRepository;
  let cmsRepository;
  let enquiryRepository;
  let tempMediaDir;
  let tempSeedDir;

  before(async () => {
    testDb = await startIsolatedTestDatabase("brixton_phase16_test");
    authRepository = createAuthRepository({
      UserModel: AdminUserModel,
      SessionModel: AdminSessionModel,
    });
    cmsRepository = createCmsRepository();
    enquiryRepository = createEnquiryRepository();
    await authRepository.ensureAllIndexes();
    await cmsRepository.ensureAllIndexes();
    tempMediaDir = fs.mkdtempSync(path.join(os.tmpdir(), "brixton-phase16-media-"));
    tempSeedDir = fs.mkdtempSync(path.join(os.tmpdir(), "brixton-phase16-seed-"));
  });

  beforeEach(async () => {
    await testDb.clearCollections(mongoose.connection);
    for (const entry of fs.readdirSync(tempMediaDir)) {
      fs.rmSync(path.join(tempMediaDir, entry), { recursive: true, force: true });
    }
  });

  after(async () => {
    if (tempMediaDir && fs.existsSync(tempMediaDir)) {
      fs.rmSync(tempMediaDir, { recursive: true, force: true });
    }
    if (tempSeedDir && fs.existsSync(tempSeedDir)) {
      fs.rmSync(tempSeedDir, { recursive: true, force: true });
    }
    if (testDb) {
      await testDb.stop();
    }
  });

  async function buildTestAppAndUsers() {
    const adminPassword = makeStrongTestPassword();
    const editorPassword = makeStrongTestPassword();
    const reviewerPassword = makeStrongTestPassword();
    const sessionSecret = crypto.randomBytes(32).toString("hex");

    await runAdminProvision({
      argv: ["--email", "admin@brixton.test", "--name", "Admin", "--password-stdin"],
      env: {},
      stdinPassword: adminPassword,
      authRepository,
    });
    await runAdminProvision({
      argv: [
        "--email",
        "editor@brixton.test",
        "--name",
        "Editor",
        "--role",
        "editor",
        "--allow-additional",
        "--password-stdin",
      ],
      env: {},
      stdinPassword: editorPassword,
      authRepository,
    });
    await runAdminProvision({
      argv: [
        "--email",
        "reviewer@brixton.test",
        "--name",
        "Reviewer",
        "--role",
        "enquiry_reviewer",
        "--allow-additional",
        "--password-stdin",
      ],
      env: {},
      stdinPassword: reviewerPassword,
      authRepository,
    });

    const application = createApp({
      databaseConnection: mongoose.connection,
      authRepository,
      cmsRepository,
      enquiryRepository,
      contentStoreMode: "mongo",
      mediaUploadDir: tempMediaDir,
      mediaUploadMaxBytes: 512000,
      sessionSecret,
      appOrigin: APP_ORIGIN,
      adminCookieSecure: true,
      nodeEnv: "test",
    });

    return {
      application,
      credentials: {
        admin: { email: "admin@brixton.test", password: adminPassword },
        editor: { email: "editor@brixton.test", password: editorPassword },
        reviewer: { email: "reviewer@brixton.test", password: reviewerPassword },
      },
    };
  }

  it("manages categories, products, optimistic locking, redirects, delete protection, and archiving", async () => {
    const { application, credentials } = await buildTestAppAndUsers();

    await withServer(application, async (baseUrl) => {
      const admin = await loginAs(baseUrl, credentials.admin.email, credentials.admin.password);

      const catCreate = await fetch(`${baseUrl}/api/v1/admin/categories`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          name: "Test Fittings",
          slug: "test-fittings",
          status: "draft",
        }),
      });
      assert.equal(catCreate.status, 201);
      const draftCat = (await catCreate.json()).data;

      const publicCatsDraft = await fetch(`${baseUrl}/api/v1/categories`);
      assert.equal(publicCatsDraft.status, 200);
      assert.equal((await publicCatsDraft.json()).data.length, 0);

      const catPublish = await fetch(`${baseUrl}/api/v1/admin/categories/${draftCat.id}`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          expectedVersion: draftCat.version,
          status: "published",
        }),
      });
      assert.equal(catPublish.status, 200);
      const publishedCat = (await catPublish.json()).data;

      const publicCatsLive = await fetch(`${baseUrl}/api/v1/categories`);
      assert.equal(publicCatsLive.status, 200);
      const liveCats = (await publicCatsLive.json()).data;
      assert.equal(liveCats.length, 1);
      assert.equal(liveCats[0].slug, "test-fittings");

      const emptyCatRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          name: "Empty Temp",
          slug: "empty-temp",
          status: "draft",
        }),
      });
      assert.equal(emptyCatRes.status, 201);
      const emptyCat = (await emptyCatRes.json()).data;

      const reorderRes = await fetch(`${baseUrl}/api/v1/admin/categories/reorder`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({ ids: [emptyCat.id, publishedCat.id] }),
      });
      assert.equal(reorderRes.status, 200);
      const reorderedCats = (await reorderRes.json()).data;
      assert.equal(reorderedCats[0].id, emptyCat.id);
      const reorderedPublishedCat = reorderedCats.find((item) => item.id === publishedCat.id);
      assert.ok(reorderedPublishedCat);

      const deleteEmptyRes = await fetch(`${baseUrl}/api/v1/admin/categories/${emptyCat.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(deleteEmptyRes.status, 200);
      assert.equal((await deleteEmptyRes.json()).data.deleted, true);

      const prodDraftRes = await fetch(`${baseUrl}/api/v1/admin/products`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          name: "Precision Test Valve",
          slug: "precision-test-valve",
          routePrefix: "service",
          categorySlug: "test-fittings",
          status: "draft",
          overview: "Precision machined valve body for industrial assemblies.",
          types: [{ name: "1/4 BSP", description: "Standard threaded variant", image: null }],
          sections: [{ heading: "Specifications", items: ["Solid brass rod", "CNC tolerance"] }],
        }),
      });
      assert.equal(prodDraftRes.status, 201);
      const draftProd = (await prodDraftRes.json()).data;

      const prodPublicDraft = await fetch(`${baseUrl}/api/v1/products/service/precision-test-valve`);
      assert.equal(prodPublicDraft.status, 404);

      const blockedCatDelete = await fetch(`${baseUrl}/api/v1/admin/categories/${publishedCat.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(blockedCatDelete.status, 409);
      assert.equal((await blockedCatDelete.json()).error.code, "CATEGORY_IN_USE");

      const prodPublishRes = await fetch(`${baseUrl}/api/v1/admin/products/${draftProd.id}`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          expectedVersion: draftProd.version,
          status: "published",
        }),
      });
      assert.equal(prodPublishRes.status, 200);
      const publishedProd = (await prodPublishRes.json()).data;

      const prodPublicLive = await fetch(`${baseUrl}/api/v1/products/service/precision-test-valve`);
      assert.equal(prodPublicLive.status, 200);
      const liveProd = (await prodPublicLive.json()).data;
      assert.equal(liveProd.name, "Precision Test Valve");
      assert.equal(liveProd.types.length, 1);

      const staleRes = await fetch(`${baseUrl}/api/v1/admin/products/${publishedProd.id}`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          expectedVersion: draftProd.version,
          name: "Should Fail",
        }),
      });
      assert.equal(staleRes.status, 409);
      assert.equal((await staleRes.json()).error.code, "VERSION_CONFLICT");

      const renameCatRes = await fetch(`${baseUrl}/api/v1/admin/categories/${publishedCat.id}`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          expectedVersion: reorderedPublishedCat.version,
          slug: "precision-fittings",
        }),
      });
      assert.equal(renameCatRes.status, 200);

      const catRedirect = await fetch(
        `${baseUrl}/api/v1/redirects/resolve?path=${encodeURIComponent("/product-category/test-fittings/")}`
      );
      assert.equal(catRedirect.status, 200);
      assert.equal((await catRedirect.json()).data.toPath, "/product-category/precision-fittings/");

      const cascadedProd = await fetch(`${baseUrl}/api/v1/products/service/precision-test-valve`);
      assert.equal(cascadedProd.status, 200);
      assert.equal((await cascadedProd.json()).data.categorySlug, "precision-fittings");

      const postCascadeAdminProd = (
        await (
          await fetch(`${baseUrl}/api/v1/admin/products/${publishedProd.id}`, {
            headers: authHeaders(admin),
          })
        ).json()
      ).data;

      const renameProdRes = await fetch(`${baseUrl}/api/v1/admin/products/${publishedProd.id}`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          expectedVersion: postCascadeAdminProd.version,
          slug: "precision-control-valve",
        }),
      });
      assert.equal(renameProdRes.status, 200);
      const renamedProd = (await renameProdRes.json()).data;

      const prodRedirect = await fetch(
        `${baseUrl}/api/v1/redirects/resolve?path=${encodeURIComponent("/service/precision-test-valve/")}`
      );
      assert.equal(prodRedirect.status, 200);
      assert.equal((await prodRedirect.json()).data.toPath, "/service/precision-control-valve/");

      const enquiryRes = await fetch(`${baseUrl}/api/v1/enquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "phase16-prod-enq-0001",
          Origin: APP_ORIGIN,
        },
        body: JSON.stringify({
          source: "product",
          name: "Buyer One",
          email: "buyer@example.com",
          message: "Requesting MOQ quote for precision control valve.",
          productId: renamedProd.id,
        }),
      });
      assert.equal(enquiryRes.status, 201);

      const archiveProdRes = await fetch(`${baseUrl}/api/v1/admin/products/${renamedProd.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(archiveProdRes.status, 200);
      const archivePayload = (await archiveProdRes.json()).data;
      assert.equal(archivePayload.archived, true);
      assert.equal(archivePayload.deleted, false);
      assert.equal(archivePayload.item.status, "archived");

      const archivedPublicRes = await fetch(
        `${baseUrl}/api/v1/products/service/precision-control-valve`
      );
      assert.equal(archivedPublicRes.status, 404);

      const unlinkedDraftRes = await fetch(`${baseUrl}/api/v1/admin/products`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          name: "Disposable Draft Part",
          slug: "disposable-draft-part",
          routePrefix: "products",
          categorySlug: "precision-fittings",
          status: "draft",
        }),
      });
      assert.equal(unlinkedDraftRes.status, 201);
      const disposableDraft = (await unlinkedDraftRes.json()).data;

      const hardDeleteRes = await fetch(`${baseUrl}/api/v1/admin/products/${disposableDraft.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(hardDeleteRes.status, 200);
      const hardDeleteData = (await hardDeleteRes.json()).data;
      assert.equal(hardDeleteData.deleted, true);
      assert.equal(hardDeleteData.archived, false);
    });
  });

  it("enforces safe media uploads, serving headers, replacement flow, and deletion protection", async () => {
    const { application, credentials } = await buildTestAppAndUsers();

    await withServer(application, async (baseUrl) => {
      const admin = await loginAs(baseUrl, credentials.admin.email, credentials.admin.password);

      const svgRes = await fetch(`${baseUrl}/api/v1/admin/media`, {
        method: "POST",
        headers: authHeaders(admin, {
          "Content-Type": "image/svg+xml",
          "X-Media-Alt": "Blocked SVG",
        }),
        body: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      });
      assert.equal(svgRes.status, 415);

      const fakePngRes = await fetch(`${baseUrl}/api/v1/admin/media`, {
        method: "POST",
        headers: authHeaders(admin, {
          "Content-Type": "image/png",
          "X-Media-Alt": "Fake PNG",
        }),
        body: Buffer.from("<script>alert(1)</script>not-a-real-png-buffer-bytes"),
      });
      assert.equal(fakePngRes.status, 422);

      const hugeRes = await fetch(`${baseUrl}/api/v1/admin/media`, {
        method: "POST",
        headers: authHeaders(admin, {
          "Content-Type": "image/png",
          "X-Media-Alt": "Too big",
        }),
        body: Buffer.alloc(600000, 1),
      });
      assert.equal(hugeRes.status, 413);

      const uploadOneRes = await fetch(`${baseUrl}/api/v1/admin/media`, {
        method: "POST",
        headers: authHeaders(admin, {
          "Content-Type": "image/png",
          "X-Media-Alt": "Valve image one",
        }),
        body: makePngBuffer(120, 90, 1),
      });
      assert.equal(uploadOneRes.status, 201);
      const mediaOne = (await uploadOneRes.json()).data;
      assert.match(mediaOne.src, /^\/media\/uploads\/[a-z0-9_]+\.png$/i);

      const uploadTwoRes = await fetch(`${baseUrl}/api/v1/admin/media`, {
        method: "POST",
        headers: authHeaders(admin, {
          "Content-Type": "image/webp",
          "X-Media-Alt": "Valve image two",
        }),
        body: makeWebpVp8lBuffer(160, 120),
      });
      assert.equal(uploadTwoRes.status, 201);
      const mediaTwo = (await uploadTwoRes.json()).data;
      assert.match(mediaTwo.src, /^\/media\/uploads\/[a-z0-9_]+\.webp$/i);

      const served = await fetch(`${baseUrl}${mediaOne.src}`);
      assert.equal(served.status, 200);
      assert.equal(served.headers.get("content-type"), "image/png");
      assert.equal(served.headers.get("x-content-type-options"), "nosniff");
      assert.equal(served.headers.get("content-security-policy"), "default-src 'none'");

      const traversalRes = await fetch(`${baseUrl}/media/uploads/..%2Fpackage.json`);
      assert.equal(traversalRes.status, 404);

      const catRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          name: "Media Test Cat",
          slug: "media-test-cat",
          status: "published",
        }),
      });
      assert.equal(catRes.status, 201);

      const prodRes = await fetch(`${baseUrl}/api/v1/admin/products`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          name: "Media Test Valve",
          slug: "media-test-valve",
          routePrefix: "service",
          categorySlug: "media-test-cat",
          status: "published",
          overview: "Product linked to uploaded media.",
          thumbnail: {
            src: mediaOne.src,
            alt: mediaOne.alt,
            width: mediaOne.width,
            height: mediaOne.height,
          },
          featuredImage: {
            src: mediaOne.src,
            alt: mediaOne.alt,
            width: mediaOne.width,
            height: mediaOne.height,
          },
        }),
      });
      assert.equal(prodRes.status, 201);
      const prod = (await prodRes.json()).data;

      const blockedDeleteOne = await fetch(`${baseUrl}/api/v1/admin/media/${mediaOne.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(blockedDeleteOne.status, 409);
      assert.equal((await blockedDeleteOne.json()).error.code, "MEDIA_IN_USE");

      const replaceRes = await fetch(`${baseUrl}/api/v1/admin/products/${prod.id}`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          expectedVersion: prod.version,
          thumbnail: {
            src: mediaTwo.src,
            alt: mediaTwo.alt,
            width: mediaTwo.width,
            height: mediaTwo.height,
          },
          featuredImage: {
            src: mediaTwo.src,
            alt: mediaTwo.alt,
            width: mediaTwo.width,
            height: mediaTwo.height,
          },
        }),
      });
      assert.equal(replaceRes.status, 200);

      const publicDetail = await (
        await fetch(`${baseUrl}/api/v1/products/service/media-test-valve`)
      ).json();
      assert.equal(publicDetail.data.featuredImage.src, mediaTwo.src);

      const deleteOneOk = await fetch(`${baseUrl}/api/v1/admin/media/${mediaOne.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(deleteOneOk.status, 200);

      const blockedDeleteTwo = await fetch(`${baseUrl}/api/v1/admin/media/${mediaTwo.id}`, {
        method: "DELETE",
        headers: authHeaders(admin),
      });
      assert.equal(blockedDeleteTwo.status, 409);
    });
  });

  it("handles posts, pages, settings validation, enquiries workflow, history privacy, RBAC, and CSRF", async () => {
    const { application, credentials } = await buildTestAppAndUsers();

    await withServer(application, async (baseUrl) => {
      const admin = await loginAs(baseUrl, credentials.admin.email, credentials.admin.password);
      const editor = await loginAs(baseUrl, credentials.editor.email, credentials.editor.password);
      const reviewer = await loginAs(
        baseUrl,
        credentials.reviewer.email,
        credentials.reviewer.password
      );

      const badPostPublish = await fetch(`${baseUrl}/api/v1/admin/posts`, {
        method: "POST",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          title: "Undated Guide",
          slug: "undated-guide",
          status: "published",
          excerpt: "Should require publishedAt date.",
          bodyBlocks: [{ tag: "p", text: "Content paragraph." }],
        }),
      });
      assert.equal(badPostPublish.status, 422);

      const draftPostRes = await fetch(`${baseUrl}/api/v1/admin/posts`, {
        method: "POST",
        headers: jsonHeaders(editor),
        body: JSON.stringify({
          title: "Brass CNC Machining Guide",
          slug: "brass-cnc-machining-guide",
          status: "draft",
          excerpt: "Practical tolerance guidance.",
          bodyBlocks: [
            { tag: "h2", text: "Tolerances" },
            { tag: "p", text: "Hold concentricity for sealing faces." },
          ],
        }),
      });
      assert.equal(draftPostRes.status, 201);
      const draftPost = (await draftPostRes.json()).data;

      assert.equal(
        (await fetch(`${baseUrl}/api/v1/posts/brass-cnc-machining-guide`)).status,
        404
      );

      const pubPostRes = await fetch(`${baseUrl}/api/v1/admin/posts/${draftPost.id}`, {
        method: "PATCH",
        headers: jsonHeaders(editor),
        body: JSON.stringify({
          expectedVersion: draftPost.version,
          publishedAt: "2026-12-28",
          status: "published",
        }),
      });
      assert.equal(pubPostRes.status, 200);
      const pubPost = (await pubPostRes.json()).data;

      const livePostRes = await fetch(`${baseUrl}/api/v1/posts/brass-cnc-machining-guide`);
      assert.equal(livePostRes.status, 200);
      assert.equal((await livePostRes.json()).data.title, "Brass CNC Machining Guide");

      const renamePostRes = await fetch(`${baseUrl}/api/v1/admin/posts/${pubPost.id}`, {
        method: "PATCH",
        headers: jsonHeaders(editor),
        body: JSON.stringify({
          expectedVersion: pubPost.version,
          slug: "brass-cnc-guide",
        }),
      });
      assert.equal(renamePostRes.status, 200);
      const renamedPost = (await renamePostRes.json()).data;

      const postRedirect = await (
        await fetch(
          `${baseUrl}/api/v1/redirects/resolve?path=${encodeURIComponent("/brass-cnc-machining-guide/")}`
        )
      ).json();
      assert.equal(postRedirect.data.toPath, "/brass-cnc-guide/");

      const archivePostRes = await fetch(`${baseUrl}/api/v1/admin/posts/${renamedPost.id}`, {
        method: "PATCH",
        headers: jsonHeaders(editor),
        body: JSON.stringify({
          expectedVersion: renamedPost.version,
          status: "archived",
        }),
      });
      assert.equal(archivePostRes.status, 200);
      assert.equal((await fetch(`${baseUrl}/api/v1/posts/brass-cnc-guide`)).status, 404);

      const homeSave = await fetch(`${baseUrl}/api/v1/admin/pages/home`, {
        method: "PATCH",
        headers: jsonHeaders(editor),
        body: JSON.stringify({
          title: "Home",
          status: "published",
          heroSlides: [{ heading: "Updated Precision Heading" }],
        }),
      });
      assert.equal(homeSave.status, 200);
      const publicHome = await (await fetch(`${baseUrl}/api/v1/pages/home`)).json();
      assert.equal(publicHome.data.heroSlides[0].heading, "Updated Precision Heading");

      const aboutSave = await fetch(`${baseUrl}/api/v1/admin/pages/aboutus`, {
        method: "PATCH",
        headers: jsonHeaders(editor),
        body: JSON.stringify({
          title: "About Us",
          status: "published",
          intro: { heading: "About Updated Factory" },
        }),
      });
      assert.equal(aboutSave.status, 200);
      const publicAbout = await (await fetch(`${baseUrl}/api/v1/pages/aboutus`)).json();
      assert.equal(publicAbout.data.intro.heading, "About Updated Factory");

      const badSettingsNav = await fetch(`${baseUrl}/api/v1/admin/settings`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          brandName: "Brixton Power",
          homeHeaderMode: "minimal",
          status: "published",
          contact: { email: "sales@brixton.test", phone: "+91 98250 12345" },
          navigation: [{ label: "Admin", href: "/admin/" }],
          footer: { contactStrip: { heading: "Talk to us", ctaLabel: "Contact", ctaHref: "/contactus/" } },
        }),
      });
      assert.equal(badSettingsNav.status, 422);

      const settingsSave = await fetch(`${baseUrl}/api/v1/admin/settings`, {
        method: "PATCH",
        headers: jsonHeaders(admin),
        body: JSON.stringify({
          brandName: "Brixton Power",
          homeHeaderMode: "minimal",
          status: "published",
          contact: {
            email: "Sales@Brixton.test",
            phone: "+91 98250 12345",
            whatsappNumber: "+91 98250 12345",
            address: "Jamnagar, Gujarat",
          },
          navigation: [{ label: "Products", href: "/products/" }],
          footer: {
            contactStrip: {
              heading: "Request Industrial Quote",
              ctaLabel: "Contact",
              ctaHref: "/contactus/",
            },
          },
        }),
      });
      assert.equal(settingsSave.status, 200);

      const publicSettings = await (await fetch(`${baseUrl}/api/v1/settings`)).json();
      assert.equal(publicSettings.data.contact.emailHref, "mailto:sales@brixton.test");
      assert.equal(publicSettings.data.contact.phoneHref, "tel:+919825012345");
      assert.equal(publicSettings.data.contact.whatsappHref, "https://wa.me/919825012345");
      assert.equal(publicSettings.data.footer.contactStrip.heading, "Request Industrial Quote");

      const secretMessage = "CONFIDENTIAL-ENQUIRY-BODY-TEXT-987654";
      const enqCreate = await fetch(`${baseUrl}/api/v1/enquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "phase16-contact-0001",
          Origin: APP_ORIGIN,
        },
        body: JSON.stringify({
          source: "contact",
          name: "QA Buyer",
          email: "qa-buyer@example.com",
          subject: "Industrial Brass Quote",
          message: secretMessage,
        }),
      });
      assert.equal(enqCreate.status, 201);
      const createdEnquiry = (await enqCreate.json()).data;

      assert.equal((await fetch(`${baseUrl}/api/v1/admin/settings`, { headers: authHeaders(editor) })).status, 403);
      assert.equal((await fetch(`${baseUrl}/api/v1/admin/enquiries`, { headers: authHeaders(editor) })).status, 403);

      for (const blockedPath of [
        "/api/v1/admin/categories",
        "/api/v1/admin/products",
        "/api/v1/admin/posts",
        "/api/v1/admin/pages",
        "/api/v1/admin/media",
        "/api/v1/admin/settings",
      ]) {
        const res = await fetch(`${baseUrl}${blockedPath}`, { headers: authHeaders(reviewer) });
        assert.equal(res.status, 403, `Expected 403 for reviewer on ${blockedPath}`);
      }

      const noCsrf = await fetch(`${baseUrl}/api/v1/admin/categories`, {
        method: "POST",
        headers: {
          Cookie: admin.cookie,
          Origin: APP_ORIGIN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "No CSRF", slug: "no-csrf", status: "draft" }),
      });
      assert.equal(noCsrf.status, 403);

      const enqListRes = await fetch(`${baseUrl}/api/v1/admin/enquiries?status=received`, {
        headers: authHeaders(reviewer),
      });
      assert.equal(enqListRes.status, 200);
      const enqList = (await enqListRes.json()).data;
      assert.equal(enqList.length, 1);

      const enqPatch1 = await fetch(`${baseUrl}/api/v1/admin/enquiries/${createdEnquiry.id}`, {
        method: "PATCH",
        headers: jsonHeaders(reviewer),
        body: JSON.stringify({ expectedVersion: 1, status: "in_review" }),
      });
      assert.equal(enqPatch1.status, 200);
      assert.equal((await enqPatch1.json()).data.status, "in_review");

      const enqStale = await fetch(`${baseUrl}/api/v1/admin/enquiries/${createdEnquiry.id}`, {
        method: "PATCH",
        headers: jsonHeaders(reviewer),
        body: JSON.stringify({ expectedVersion: 1, status: "responded" }),
      });
      assert.equal(enqStale.status, 409);

      const enqPatch2 = await fetch(`${baseUrl}/api/v1/admin/enquiries/${createdEnquiry.id}`, {
        method: "PATCH",
        headers: jsonHeaders(reviewer),
        body: JSON.stringify({ expectedVersion: 2, status: "responded" }),
      });
      assert.equal(enqPatch2.status, 200);
      assert.equal((await enqPatch2.json()).data.status, "responded");

      const historyRes = await fetch(`${baseUrl}/api/v1/admin/history`, {
        headers: authHeaders(admin),
      });
      assert.equal(historyRes.status, 200);
      const historyJson = await historyRes.json();
      assert.ok(historyJson.data.length >= 6);
      assert.equal(JSON.stringify(historyJson).includes(secretMessage), false);
    });
  });

  it("seeds MongoDB idempotently without duplicating or overwriting records and blocks preview in production", async () => {
    const seedFile = path.join(tempSeedDir, "seed-sample.json");
    fs.writeFileSync(
      seedFile,
      JSON.stringify({
        datasetStage: "preview",
        settings: {
          brandName: "Seed Brand",
          homeHeaderMode: "minimal",
          contact: { email: "seed@example.com" },
          navigation: [{ label: "Products", href: "/products/" }],
          footer: {},
          status: "published",
          approved: true,
        },
        pages: {
          home: { title: "Seed Home", heroSlides: [], status: "published", approved: true },
        },
        categories: [
          {
            id: "cat_seed_001",
            name: "Seed Category",
            slug: "seed-category",
            legacyPath: "/product-category/seed-category/",
            sortOrder: 1,
            status: "draft",
            approved: false,
          },
        ],
        products: [
          {
            id: "prod_seed_001",
            slug: "seed-product",
            legacyPath: "/service/seed-product/",
            categorySlug: "seed-category",
            name: "Seed Product",
            sortOrder: 1,
            thumbnail: {
              src: "/media/products/seed-product.webp",
              alt: "Seed Product",
              width: 320,
              height: 240,
            },
            imageStatus: "Thumbnail only",
            overview: "Seed overview.",
            status: "draft",
            approved: false,
          },
        ],
        posts: [],
      }),
      "utf8"
    );

    const store = createMongoCatalogueStore({
      cmsRepository,
      databaseConnection: mongoose.connection,
    });

    await assert.rejects(
      () =>
        runCmsSeed({
          argv: ["--stage", "preview", "--file", seedFile],
          nodeEnv: "production",
          cmsRepository,
          catalogueStore: store,
        }),
      /forbidden in production/i
    );

    const first = await runCmsSeed({
      argv: ["--stage", "preview", "--file", seedFile],
      nodeEnv: "test",
      cmsRepository,
      catalogueStore: store,
    });
    assert.equal(first.counts.created.categories, 1);
    assert.equal(first.counts.created.products, 1);
    const seededProduct = await cmsRepository.findProductById("prod_seed_001");
    assert.equal(seededProduct.imageStatus, "Matched");

    const existingCat = await cmsRepository.findCategoryById("cat_seed_001");
    await cmsRepository.updateCategoryWithVersion("cat_seed_001", existingCat.version, {
      name: "Staff Renamed Category",
    });

    const second = await runCmsSeed({
      argv: ["--stage", "preview", "--file", seedFile],
      nodeEnv: "test",
      cmsRepository,
      catalogueStore: store,
    });
    assert.equal(second.counts.created.categories, 0);
    assert.equal(second.counts.skippedExisting.categories, 1);
    assert.equal(second.counts.created.products, 0);
    assert.equal(second.counts.skippedExisting.products, 1);

    const persistedCat = await cmsRepository.findCategoryById("cat_seed_001");
    assert.equal(persistedCat.name, "Staff Renamed Category");
  });
});
