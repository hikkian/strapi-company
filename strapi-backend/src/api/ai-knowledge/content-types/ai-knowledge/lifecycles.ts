export default {
  // При создании новой записи
  async afterCreate(event) {
    const { result } = event;
    const service = strapi.service('api::ai-knowledge.ai-knowledge') as any;
    if (service) await service.indexToVectorDb(result.documentId);
  },

  // При обновлении (например, заменили файл или нажали Save)
  async afterUpdate(event) {
    const { result } = event;
    const service = strapi.service('api::ai-knowledge.ai-knowledge') as any;
    if (service) await service.indexToVectorDb(result.documentId);
  },

  // ПРИ УДАЛЕНИИ (нажали Delete в админке)
  async afterDelete(event) {
    const { result } = event;
    const service = strapi.service('api::ai-knowledge.ai-knowledge') as any;

    // В Strapi 5 ID удаленной записи лежит в result.id или result.documentId
    const idToDelete = result.id || result.documentId;

    if (service && idToDelete) {
      await service.removeFromVectorDb(idToDelete);
    }
  },

  // Если удаляем сразу несколько через чекбоксы
  async afterDeleteMany(event) {
    const { params } = event;
    const service = strapi.service('api::ai-knowledge.ai-knowledge') as any;
    const ids = params?.where?.id?.$in || [];

    if (service && ids.length > 0) {
      for (const id of ids) {
        await service.removeFromVectorDb(id);
      }
    }
  }
};