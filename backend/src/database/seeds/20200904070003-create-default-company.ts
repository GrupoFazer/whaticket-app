import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    return queryInterface.sequelize.transaction(async t => {
      const companyExists = await queryInterface.rawSelect("Companies", {
        where: { id: 1 }
      }, ["id"]);

      if (!companyExists) {
        await queryInterface.bulkInsert("Companies", [{
          name: "Ojos Chat",
          createdAt: new Date(),
          updatedAt: new Date()
        }], { transaction: t });
      }
    });
  },

  down: async (queryInterface: QueryInterface) => {
    return queryInterface.sequelize.transaction(async t => {
      await queryInterface.bulkDelete("Companies", { id: 1 }, { transaction: t });
    });
  }
};
