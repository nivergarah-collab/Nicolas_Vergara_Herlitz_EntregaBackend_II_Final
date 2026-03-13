import { userDBManager } from "../dao/userDBManager.js";

class UserRepository {
  constructor() {
    this.dao = new userDBManager();
  }

  async getUserByEmail(email) {
    return await this.dao.getUserByEmail(email);
  }

  async getUserByID(id) {
    return await this.dao.getUserByID(id);
  }

  async createUser(userData) {
    return await this.dao.createUser(userData);
  }

  async updateUser(id, userData) {
    return await this.dao.updateUser(id, userData);
  }

  async deleteUser(id) {
    return await this.dao.deleteUser(id);
  }

  async getAllUsers() {
    return await this.dao.getAllUsers();
  }
}

export default UserRepository;
