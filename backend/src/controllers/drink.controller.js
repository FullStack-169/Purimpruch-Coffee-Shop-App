// src/controllers/drink.controller.js

export function createDrinkController(drinkService) {
  return {
    async list(req, res) {
      const result = await drinkService.listDrinks(req.query);
      res.status(200).json(result);
    },

    async getById(req, res) {
      const drink = await drinkService.getDrink(req.params.id);
      res.status(200).json({ data: drink });
    },

    async create(req, res) {
      const drink = await drinkService.createDrink(req.body);
      res.setHeader('Location', `/api/drinks/${drink.id}`);
      res.status(201).json({ data: drink });
    },

    async update(req, res) {
      const drink = await drinkService.updateDrink(req.params.id, req.body);
      res.status(200).json({ data: drink });
    },

    async remove(req, res) {
      await drinkService.deleteDrink(req.params.id);
      res.status(204).end();
    },
  };
}
