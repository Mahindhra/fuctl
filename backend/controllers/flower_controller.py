from flask import jsonify, request
from backend.models.repositories import FlowerRepository


def list_flowers_controller():
    search = request.args.get("search", "").strip() or None
    category = request.args.get("category", "").strip() or None
    flowers = FlowerRepository.list_species(search=search, category=category)
    categories = FlowerRepository.list_categories()
    return jsonify({"flowers": flowers, "categories": categories}), 200


def get_flower_controller(species_id: int):
    flower = FlowerRepository.find_by_id(species_id)
    if not flower:
        return jsonify({"error": "Flower species not found."}), 404
    return jsonify({"flower": flower}), 200
