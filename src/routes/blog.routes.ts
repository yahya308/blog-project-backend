import { Router } from "express";
import {
  createBlog,
  getPublishedBlogs,
  getAdminBlogs,
  getPublishedBlogBySlug,
  getAdminBlogById,
  updateBlog,
  deleteBlog,
} from "../controllers/blog.controller.js";
import authenticate from "../middleware/auth.middleware.js";
import authorizeAdmin from "../middleware/authorize.middleware.js";
import { generateBlogDraft } from "../controllers/blog-generation.controller.js";

const router = Router();

router.post("/", authenticate, authorizeAdmin, createBlog);
router.post("/generate", authenticate, authorizeAdmin, generateBlogDraft);
router.get("/", getPublishedBlogs);
router.get("/admin", authenticate, authorizeAdmin, getAdminBlogs);
router.get("/admin/:id", authenticate, authorizeAdmin, getAdminBlogById);
router.patch("/admin/:id", authenticate, authorizeAdmin, updateBlog);
router.delete("/admin/:id", authenticate, authorizeAdmin, deleteBlog);
router.get("/:slug", getPublishedBlogBySlug);

export default router;
