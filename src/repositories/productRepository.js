import { productDBManager } from "../dao/productDBManager.js";

class ProductRepository {
  constructor() {
    this.dao = new productDBManager();
  }

  async getAllProducts(params) {
    return await this.dao.getAllProducts(params);
  }

  async getProductByID(pid) {
    return await this.dao.getProductByID(pid);
  }

  async createProduct(product) {
    return await this.dao.createProduct(product);
  }

  async updateProduct(pid, productUpdate) {
    return await this.dao.updateProduct(pid, productUpdate);
  }

  async deleteProduct(pid) {
    return await this.dao.deleteProduct(pid);
  }
}

export default ProductRepository;
