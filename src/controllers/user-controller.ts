import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user-service';
import { ApiResponse, User } from '../types';
import { ValidationError } from '../utils/errors';
import { body, param, validationResult } from 'express-validator';

export class UserController {
  constructor(private userService: UserService) {}

  async getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError(errors.array()[0].msg);
      }

      const idParam = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const id = parseInt(idParam, 10);
      const user = await this.userService.getUserById(id);

      const response: ApiResponse<User> = {
        success: true,
        message: `User with ID ${id} retrieved successfully`,
        data: user,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError(errors.array()[0].msg);
      }

      const { name, email } = req.body;
      const user = await this.userService.createUser({ name, email });

      const response: ApiResponse<User> = {
        success: true,
        data: user,
        message: 'User created successfully',
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }
}

export const validateUserId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Please provide a valid user ID. The ID must be a positive integer.'),
];

export const validateCreateUser = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required. Please provide a valid name for the user.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage(
      'Please provide a valid email address in the correct format (e.g., user@example.com).'
    ),
];
