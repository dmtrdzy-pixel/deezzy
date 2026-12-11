import { SlashCommandBuilder } from "discord.js";
import { HIERARCHY_ROLES } from "../config.js";
import { runRoleChange } from "../lib/rank-system.js";

export default {
  data: new SlashCommandBuilder()
    .setName("rank")
    .setDescription("Attribue un rôle de la hiérarchie à un membre.")
    .setDefaultMemberPermissions(0n)
    .addUserOption((option) =>
      option
        .setName("membre")
        .setDescription("Membre à promouvoir.")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("role")
        .setDescription("Rôle à attribuer.")
        .setRequired(true)
        .addChoices(
          ...HIERARCHY_ROLES.map(({ name, id }) => ({
            name,
            value: id,
          })),
        ),
    ),
  async execute(interaction) {
    await runRoleChange(interaction, "rank");
  },
};
