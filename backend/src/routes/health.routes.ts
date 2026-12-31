import { Router } from 'express';
import { liveness, readiness, version } from '../controllers/health.controller';

const router = Router();

router.get('/live', liveness);
router.get('/ready', readiness);

export default router;
