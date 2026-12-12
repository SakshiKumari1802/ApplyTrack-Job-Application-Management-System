import mongoose from 'mongoose'
import { APPLICATION_STATUSES } from '../constants/applicationStatus.js'

const jobApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    jobRole: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Applied',
      required: true,
    },
    applicationDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
  },
  { timestamps: true },
)

jobApplicationSchema.index({ user: 1, createdAt: -1 })
jobApplicationSchema.index({ user: 1, status: 1, applicationDate: -1 })
jobApplicationSchema.index({ user: 1, status: 1, interviewDate: 1 })

const JobApplication =
  mongoose.models.JobApplication ||
  mongoose.model('JobApplication', jobApplicationSchema)

export default JobApplication
