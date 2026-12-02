export function createProductService(db) {
  return {
    list() {
      return db.product.findMany({ orderBy: { id: 'asc' } });
    },

    findById(id) {
      return db.product.findUnique({ where: { id } });
    },

    create(data) {
      return db.product.create({ data });
    },

    update(id, data) {
      return db.product.update({
        where: { id },
        data: { ...data, description: data.description ?? null },
      });
    },

    remove(id) {
      return db.product.delete({ where: { id } });
    },
  };
}
