import { createPrefixCommand } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("ping", async (message) =>
  message.reply(`🏓 Pong ! Latence : **${Math.round(message.client.ws.ping)} ms**.`),
);
