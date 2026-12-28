const fs = require('fs');
const path = require('path');
const express = require('express');
const {
    Client,
    Collection,
    GatewayIntentBits,
    PermissionFlagsBits,
    REST,
    Routes
} = require('discord.js');

const TOKEN = process.env.TOKEN;
const PORT = process.env.PORT || 3000;
const TRAP_FILE = path.join(__dirname, 'trapChannels.json');
const COMMANDS_DIR = path.join(__dirname, 'commands');

if (!TOKEN) {
    console.error('Error: No se encontró process.env.TOKEN | .gg | By: Mafia');
    process.exit(1);
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.commands = new Collection();

// --- LEER CANALES TRAMPA DESDE JSON ---
function getTrapChannels() {
    if (!fs.existsSync(TRAP_FILE)) return [];
    try {
        const data = JSON.parse(fs.readFileSync(TRAP_FILE, 'utf8'));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

// --- CARGAR COMANDOS DESDE ./commands ---
const commandsPayload = [];

if (fs.existsSync(COMMANDS_DIR)) {
    const commandFiles = fs
        .readdirSync(COMMANDS_DIR)
        .filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(COMMANDS_DIR, file);
        const command = require(filePath);

        if (command && command.data && typeof command.execute === 'function') {
            client.commands.set(command.data.name, command);
            commandsPayload.push(command.data.toJSON());
        } else {
            console.warn(`Aviso: ${file} no exporta { data, execute } correctamente.`);
        }
    }
}

// --- REGISTRAR SLASH COMMANDS AL ENCENDER ---
client.once('clientReady', async () => {
    const rest = new REST({ version: '10' }).setToken(TOKEN);

    try {
        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commandsPayload }
        );
        console.log(`Bot conectado como ${client.user.tag} | Comandos cargados: ${commandsPayload.length} | .gg | By: Mafia`);
    } catch (error) {
        console.error('Error al registrar comandos en Discord:', error);
    }
});

// --- EJECUTAR SLASH COMMANDS ---
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(`Error ejecutando /${interaction.commandName}:`, error);
        const replyData = {
            content: '❌ Hubo un error al ejecutar este comando.',
            ephemeral: true
        };

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(replyData).catch(() => {});
        } else {
            await interaction.reply(replyData).catch(() => {});
        }
    }
});

// --- AUTO-BAN EN CANALES TRAMPA ---
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    const trapChannels = getTrapChannels();
    if (!trapChannels.includes(message.channel.id)) return;

    const member = message.member;
    const botMember = message.guild.members.me;
    if (!member || !botMember) return;

    if (
        member.permissions.has(PermissionFlagsBits.Administrator) ||
        member.roles.highest.position >= botMember.roles.highest.position
    ) {
        return;
    }

    try {
        await message.delete().catch(() => {});
        await member.ban({
            reason: 'Escribió en el canal trampa (/canalban) — .gg | By: Mafia'
        });

        const notice = await message.channel.send({
            content: `🔨 **${message.author.tag}** fue baneado automáticamente por escribir en el canal trampa.`
        });
        setTimeout(() => notice.delete().catch(() => {}), 5000);
    } catch (error) {
        console.error('Error al banear en canal trampa:', error);
    }
});

// --- SERVIDOR HTTP BÁSICO (PARA RENDER / WEB) ---
const app = express();
app.use(express.json());

if (fs.existsSync(path.join(__dirname, 'public'))) {
    app.use(express.static(path.join(__dirname, 'public')));
}

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', brand: '.gg | By: Mafia' });
});

app.listen(PORT, () => {
    console.log(`Servidor escuchando en puerto ${PORT} | .gg | By: Mafia`);
});

client.login(TOKEN);