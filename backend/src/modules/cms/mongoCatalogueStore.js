export function createMongoCatalogueStore({ cmsRepository, databaseConnection }) {
  let generation = 1;
  let cachedGeneration = 0;
  let cachedSnapshot = null;

  function invalidatePublicationCache() {
    generation += 1;
    cachedSnapshot = null;
  }

  function getCacheGeneration() {
    return generation;
  }

  function checkReadiness() {
    if (!databaseConnection || databaseConnection.readyState !== 1) {
      return {
        ready: false,
        status: "down",
        reason: "database_disconnected",
      };
    }
    return {
      ready: true,
      status: "up",
      stage: "mongo",
    };
  }

  async function getSnapshot() {
    if (!databaseConnection || databaseConnection.readyState !== 1) {
      const error = new Error("Catalogue database is unavailable");
      error.code = "CATALOGUE_UNAVAILABLE";
      throw error;
    }

    if (cachedSnapshot && cachedGeneration === generation) {
      return cachedSnapshot;
    }

    const requestGeneration = generation;
    const snapshot = await cmsRepository.loadCatalogueSnapshot();
    if (requestGeneration === generation) {
      cachedSnapshot = snapshot;
      cachedGeneration = requestGeneration;
    }
    return snapshot;
  }

  return {
    requiresApproved: true,
    checkReadiness,
    getSnapshot,
    invalidatePublicationCache,
    getCacheGeneration,
  };
}
