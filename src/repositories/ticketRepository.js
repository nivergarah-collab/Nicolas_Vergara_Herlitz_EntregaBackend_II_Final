import { ticketDBManager } from "../dao/ticketDBManager.js";

class TicketRepository {
  constructor() {
    this.dao = new ticketDBManager();
  }

  async createTicket({ amount, purchaser }) {
    return await this.dao.createTicket({ amount, purchaser });
  }

  async getTicketByCode(code) {
    return await this.dao.getTicketByCode(code);
  }

  async getTicketsByEmail(email) {
    return await this.dao.getTicketsByEmail(email);
  }
}

export default TicketRepository;
