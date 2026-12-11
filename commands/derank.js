import { SlashCommandBuilder } from "discord.js";
import { runRoleChange } from "../lib/rank-system.js";

export default {
  data: new SlashCommandBuilder()
    .setName("derank")
    .setDescription("Retire un membre de la hiérarchie.")
    .setDefaultMemberPermissions(0n)
    .addUserOption((option) =>
      option
        .setName("membre")
        .setDescription("Membre à retirer de la hiérarchie.")
        .setRequired(true),
    ),
  async execute(interaction) {
    await runRoleChange(interaction, "derank");
  },
};
