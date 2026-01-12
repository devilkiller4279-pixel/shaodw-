require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require("discord.js");

/* ───────── CLIENT ───────── */
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

/* ───────── COMMANDS ───────── */
const commands = [
  new SlashCommandBuilder().setName("serverinfo").setDescription("Show server info"),

  new SlashCommandBuilder().setName("verify-panel").setDescription("Send verification panel"),

  new SlashCommandBuilder().setName("ticket-panel").setDescription("Send ticket panel"),

  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a user")
    .addUserOption(o =>
      o.setName("user").setDescription("User to warn").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a user")
    .addUserOption(o =>
      o.setName("user").setDescription("User to kick").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeout a user")
    .addUserOption(o =>
      o.setName("user").setDescription("User").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("minutes").setDescription("Minutes").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("purge")
    .setDescription("Delete messages")
    .addIntegerOption(o =>
      o.setName("amount").setDescription("Amount").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("addrole")
    .setDescription("Add role to user")
    .addUserOption(o =>
      o.setName("user").setDescription("User").setRequired(true)
    )
    .addRoleOption(o =>
      o.setName("role").setDescription("Role").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("removerole")
    .setDescription("Remove role from user")
    .addUserOption(o =>
      o.setName("user").setDescription("User").setRequired(true)
    )
    .addRoleOption(o =>
      o.setName("role").setDescription("Role").setRequired(true)
    )
].map(cmd => cmd.toJSON());

/* ───────── REGISTER COMMANDS ───────── */
const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log("✅ Slash commands registered");
})();

/* ───────── READY ───────── */
client.once("ready", () => {
  console.log(`🛡️ Shadow Guardian online`);
});

/* ───────── INTERACTIONS ───────── */
client.on("interactionCreate", async interaction => {

  /* ───── SLASH COMMANDS ───── */
  if (interaction.isChatInputCommand()) {
    await interaction.deferReply({ ephemeral: false });

    const { commandName } = interaction;

    /* SERVER INFO */
    if (commandName === "serverinfo") {
      const g = interaction.guild;
      const owner = await g.fetchOwner();

      const embed = new EmbedBuilder()
        .setTitle(`Info for ${g.name}`)
        .setThumbnail(g.iconURL({ dynamic: true }))
        .addFields(
          { name: "Owner", value: `<@${owner.id}>`, inline: true },
          { name: "Members", value: `${g.memberCount}`, inline: true },
          { name: "Roles", value: `${g.roles.cache.size}`, inline: true }
        )
        .setFooter({ text: "Protected by Shadow Guardian 🛡️" })
        .setColor(0x7b2cff);

      return interaction.editReply({ embeds: [embed] });
    }

    /* VERIFY PANEL */
    if (commandName === "verify-panel") {
      const btn = new ButtonBuilder()
        .setCustomId("verify_btn")
        .setLabel("✅ Verify")
        .setStyle(ButtonStyle.Success);

      return interaction.editReply({
        content: "🔐 Click to verify",
        components: [new ActionRowBuilder().addComponents(btn)]
      });
    }

    /* TICKET PANEL */
    if (commandName === "ticket-panel") {
      const btn = new ButtonBuilder()
        .setCustomId("create_ticket")
        .setLabel("🎫 Create Ticket")
        .setStyle(ButtonStyle.Primary);

      return interaction.editReply({
        content: "⚠️ Useless tickets may result in a ban",
        components: [new ActionRowBuilder().addComponents(btn)]
      });
    }

    /* MODERATION */
    if (commandName === "kick") {
      await interaction.options.getMember("user").kick();
      return interaction.editReply("👢 User kicked");
    }

    if (commandName === "timeout") {
      const u = interaction.options.getMember("user");
      const m = interaction.options.getInteger("minutes");
      await u.timeout(m * 60000);
      return interaction.editReply("⏳ User timed out");
    }

    if (commandName === "purge") {
      const a = interaction.options.getInteger("amount");
      await interaction.channel.bulkDelete(a, true);
      return interaction.editReply("🧹 Messages deleted");
    }

    if (commandName === "addrole") {
      const u = interaction.options.getMember("user");
      const r = interaction.options.getRole("role");
      await u.roles.add(r);
      return interaction.editReply("✅ Role added");
    }

    if (commandName === "removerole") {
      const u = interaction.options.getMember("user");
      const r = interaction.options.getRole("role");
      await u.roles.remove(r);
      return interaction.editReply("❌ Role removed");
    }

    if (commandName === "warn") {
      return interaction.editReply("⚠️ User warned");
    }
  }

  /* ───── BUTTONS ───── */
  if (interaction.isButton()) {

    /* VERIFY */
    if (interaction.customId === "verify_btn") {
      await interaction.member.roles.add(process.env.VERIFY_ROLE_ID);
      return interaction.reply({ content: "✅ Verified", ephemeral: true });
    }

    /* CREATE TICKET (MODAL) */
    if (interaction.customId === "create_ticket") {
      const modal = new ModalBuilder()
        .setCustomId("ticket_reason_modal")
        .setTitle("🎟️ Create Ticket");

      const reasonInput = new TextInputBuilder()
        .setCustomId("reason")
        .setLabel("Reason (Useless tickets may result in a ban)")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(reasonInput)
      );

      return interaction.showModal(modal);
    }

    /* CLOSE TICKET */
    if (interaction.customId === "close_ticket") {
      await interaction.member.roles.remove(process.env.TICKET_ROLE_ID);
      await interaction.reply("🔒 Closing ticket...");
      setTimeout(() => interaction.channel.delete(), 3000);
    }
  }

  /* ───── MODAL SUBMIT ───── */
  if (interaction.isModalSubmit() && interaction.customId === "ticket_reason_modal") {
    await interaction.deferReply({ ephemeral: true });

    const reason = interaction.fields.getTextInputValue("reason");

    await interaction.member.roles.add(process.env.TICKET_ROLE_ID);

    const ch = await interaction.guild.channels.create({
      name: `ticket-${interaction.user.username}`,
      permissionOverwrites: [
        { id: interaction.guild.id, deny: ["ViewChannel"] },
        { id: interaction.user.id, allow: ["ViewChannel", "SendMessages"] },
        { id: process.env.SUPPORT_ROLE_ID, allow: ["ViewChannel", "SendMessages"] }
      ]
    });

    const closeBtn = new ButtonBuilder()
      .setCustomId("close_ticket")
      .setLabel("🔒 Close Ticket")
      .setStyle(ButtonStyle.Danger);

    await ch.send({
      content:
        `🎟️ **New Ticket**\n` +
        `👤 User: ${interaction.user}\n` +
        `📝 **Reason:** ${reason}\n\n` +
        `⚠️ Useless tickets may result in a ban`,
      components: [new ActionRowBuilder().addComponents(closeBtn)]
    });

    return interaction.editReply({ content: `✅ Ticket created: ${ch}` });
  }
});

/* ───────── LOGIN ───────── */
client.login(process.env.TOKEN);
