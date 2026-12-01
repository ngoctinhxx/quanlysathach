import { Router } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { success } from '../utils/apiResponse.js';

const router = Router();
router.get('/', (req, res) => success(res, {
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  databaseName: mongoose.connection.name || env.databaseName,
}));
export default router;
