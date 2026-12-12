import { Router } from 'express'
import {
  stats,
  upcomingInterviews,
} from '../controllers/dashboard.controller.js'

const router = Router()

router.get('/stats', stats)
router.get('/upcoming-interviews', upcomingInterviews)

export default router
