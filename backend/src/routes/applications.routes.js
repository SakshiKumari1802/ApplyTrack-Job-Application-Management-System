import { Router } from 'express'
import {
  create,
  getOne,
  list,
  remove,
  update,
} from '../controllers/applications.controller.js'
import { validate, validateQuery } from '../middleware/validate.js'
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/application.validators.js'

const router = Router()

router
  .route('/')
  .post(validate(createApplicationSchema), create)
  .get(validateQuery(listApplicationsQuerySchema), list)

router
  .route('/:id')
  .get(getOne)
  .put(validate(updateApplicationSchema), update)
  .delete(remove)

export default router
