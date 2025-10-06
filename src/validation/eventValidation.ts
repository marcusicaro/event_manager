import Joi from 'joi';
import { EventStatus } from '../types/event';

export const createEventSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required().messages({
    'string.empty': 'Title cannot be empty',
    'string.max': 'Title cannot exceed 200 characters',
    'any.required': 'Title is required'
  }),
  startAt: Joi.string().isoDate().required().messages({
    'string.isoDate': 'startAt must be a valid ISO datetime',
    'any.required': 'startAt is required'
  }),
  endAt: Joi.string().isoDate().required().messages({
    'string.isoDate': 'endAt must be a valid ISO datetime',
    'any.required': 'endAt is required'
  }),
  location: Joi.string().trim().min(1).required().messages({
    'string.empty': 'Location cannot be empty',
    'any.required': 'Location is required'
  }),
  status: Joi.string().valid(...Object.values(EventStatus)).default(EventStatus.DRAFT),
  internalNotes: Joi.string().allow('').optional(),
  createdBy: Joi.string().email().optional()
}).custom((value, helpers) => {
  const startAt = new Date(value.startAt);
  const endAt = new Date(value.endAt);
  const now = new Date();

  if (startAt <= now) {
    return helpers.error('custom.startAtInPast');
  }

  if (startAt >= endAt) {
    return helpers.error('custom.startAtAfterEndAt');
  }

  return value;
}).messages({
  'custom.startAtInPast': 'Events cannot start in the past',
  'custom.startAtAfterEndAt': 'startAt must be before endAt'
});

export const updateEventSchema = Joi.object({
  status: Joi.string().valid(...Object.values(EventStatus)).optional(),
  internalNotes: Joi.string().allow('').optional()
}).min(1).messages({
  'object.min': 'At least one field must be provided'
});

export const queryParamsSchema = Joi.object({
  dateFrom: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional().messages({
    'string.pattern.base': 'dateFrom must be in YYYY-MM-DD format'
  }),
  dateTo: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional().messages({
    'string.pattern.base': 'dateTo must be in YYYY-MM-DD format'
  }),
  locations: Joi.string().optional(),
  status: Joi.string().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20)
});