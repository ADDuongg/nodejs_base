import { NotFoundError } from '../../common/errors';
import { createUsersRepository } from './users.repository';

export function createUsersService(usersRepo: ReturnType<typeof createUsersRepository>) {
  return {
    async getProfile(userId: string) {
      const user = await usersRepo.findById(userId);
      if (!user) throw new NotFoundError('User not found');
      return user;
    },

    async updateProfile(userId: string, data: { firstName?: string; lastName?: string }) {
      return usersRepo.updateProfile(userId, data);
    },

    async deleteAccount(userId: string) {
      await usersRepo.softDelete(userId);
    },
  };
}
