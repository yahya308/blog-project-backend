import {
  createCategory,
  getCategories,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";
import { Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import authorizeAdmin from "../middleware/authorize.middleware.js";

const router = Router();

router.post("/", authenticate, authorizeAdmin, createCategory);
router.get("/", getCategories);
router.get("/:slug", getCategoryBySlug);
router.patch("/:id", authenticate, authorizeAdmin, updateCategory);
router.delete("/:id", authenticate, authorizeAdmin, deleteCategory);

export default router;
