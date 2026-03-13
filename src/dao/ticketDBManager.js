import { ticketModel } from "./models/ticketModel.js";
import crypto from "crypto";

class ticketDBManager {
  async createTicket({ amount, purchaser }) {
    const code = crypto.randomBytes(12).toString("hex");
    return await ticketModel.create({
      code,
      purchase_datetime: new Date(),
      amount,
      purchaser,
    });
  }

  async getTicketByCode(code) {
    return await ticketModel.findOne({ code });
  }

  async getTicketsByEmail(email) {
    return await ticketModel.find({ purchaser: email });
  }
}

export { ticketDBManager };
