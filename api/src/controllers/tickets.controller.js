const ticketService = require("../services/tickets.service");

async function listMine(req, res) {
  const tickets = await ticketService.listMyTickets(req.user.id);
  res.json({ tickets });
}

// No login: a gate scanner needs this to check QR codes offline.
async function publicKey(req, res) {
  res.json(ticketService.getPublicKey());
}

module.exports = { listMine, publicKey };
