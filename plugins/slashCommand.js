const { REST, Routes, ApplicationCommandType } = require('discord.js');
const path = require('path');
const fs = require('fs').promises;
const Table = require('cli-table3');
const colors = require('colors');
const mongoose = require('mongoose');
const chokidar = require('chokidar');

const connectToDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_DB);
        return true;
    } catch (error) {
        console.error(colors.red('🍃 Error connecting to MongoDB:'), error);
        return false;
    }
};

module.exports = async (client = {}) => {
    const botTag = client.user?.tag || 'DevCord Team';
    const botAvatar = client.user?.avatarURL() || 'No Avatar';
    const guildCount = client.guilds?.cache.size || 0;
    const userCount = client.users?.cache.size || 0;
    const dbConnected = await connectToDatabase();

    const table = new Table({
        chars: {
            'top': '═', 'top-mid': '╤', 'top-left': '╔', 'top-right': '╗',
            'bottom': '═', 'bottom-mid': '╧', 'bottom-left': '╚', 'bottom-right': '╝',
            'left': '║', 'left-mid': '╟', 'mid': '─', 'mid-mid': '┼',
            'right': '║', 'right-mid': '╢', 'middle': '│'
        },
        style: { head: ['red'], border: ['white'] }
    });

    table.push(
        [{ colSpan: 3, content: colors.blue('╔═══════════ BOT INFORMATION ═══════════╗'), hAlign: 'center' }],
        [colors.white('Bot Tag'), colors.green(botTag), colors.blue('Avatar URL')],
        [colors.white('Guilds'), colors.green(guildCount.toString()), colors.blue(botAvatar)],
        [colors.white('Users'), colors.green(userCount.toString()), ''],
        [{ colSpan: 3, content: colors.blue('╠══════════ SYSTEM INFORMATION ══════════╣'), hAlign: 'center' }],
        [colors.white('MongoDB'), dbConnected ? colors.green('✓ Connected') : colors.red('✗ Disconnected'), colors.blue(`URL: ${process.env.MONGO_DB?.split('@')[1] || 'N/A'}`)]
    );

    const { slashcmd } = require('../controller/authority');
    
    if (!slashcmd) {
        table.push([colors.red('Commands'), colors.red('✗ Disabled'), '']);
        console.log(table.toString());
        return;
    }

    const commands = client.commands || new Map();
    const commandsArray = [];
    const organizedCommands = [];

    const loadCommands = async () => {
        try {
            commands.clear();
            commandsArray.length = 0;
            organizedCommands.length = 0;

            const slashCommandsPath = path.join(__dirname, '../slashCommands');
            const contextCommandsPath = path.join(__dirname, '../context');

            const loadCommandsFromDirectory = async (basePath, type = 'SLASH') => {
                const folders = await fs.readdir(basePath);
                const loadedNames = new Set();

                for (const folder of folders) {
                    const folderPath = path.join(basePath, folder);
                    const folderStat = await fs.stat(folderPath);
                    
                    if (!folderStat.isDirectory()) continue;

                    let subFolders;
                    try {
                        subFolders = await fs.readdir(folderPath);
                    } catch (error) {
                        continue;
                    }

                    for (const subFolder of subFolders) {
                        const subFolderPath = path.join(folderPath, subFolder);
                        const subFolderStat = await fs.stat(subFolderPath);
                        
                        if (!subFolderStat.isDirectory()) {
                            if (subFolder.endsWith('.js')) {
                                await processCommand(folderPath, subFolder, folder, type, loadedNames);
                            }
                            continue;
                        }

                        const files = await fs.readdir(subFolderPath);
                        for (const file of files) {
                            if (!file.endsWith('.js')) continue;
                            await processCommand(subFolderPath, file, `${folder}/${subFolder}`, type, loadedNames);
                        }
                    }
                }
            };

            const processCommand = async (folderPath, file, folder, type, loadedNames) => {
                const commandPath = path.join(folderPath, file);
                let command;
            
                try {
                    delete require.cache[require.resolve(commandPath)];
                    command = require(commandPath);
                } catch (error) {
                    console.error(colors.red(`Failed to load command ${file}:`), error);
                    return;
                }
            
                if (!command.data) return;
            
                if (loadedNames.has(command.data.name)) {
                    console.warn(colors.red(`Duplicate command name found:`), colors.white(command.data.name), colors.red(`. Skipping ${file} in folder ${folder}`));
                    return;
                }
            
                loadedNames.add(command.data.name);
                commands.set(command.data.name, command);
                commandsArray.push(command.data.toJSON());
                organizedCommands.push({
                    folder,
                    file,
                    command: command.data.name,
                    type: command.data.type || 'CHAT_INPUT'
                });
            };
            

            await loadCommandsFromDirectory(slashCommandsPath, 'SLASH');
            await loadCommandsFromDirectory(contextCommandsPath, 'CONTEXT');

            const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: commandsArray }
            );

            console.log(colors.green('Commands reloaded successfully.'));
            updateTable();
        } catch (error) {
            console.error(colors.red('Error loading commands:'), error);
        }
    };

    const updateTable = () => {
        table.splice(6);
        const totalCommands = organizedCommands.length;
        const slashCommands = organizedCommands.filter(cmd => !cmd.type || cmd.type === 'CHAT_INPUT').length;
        const contextMenuCommands = organizedCommands.filter(cmd => cmd.type !== 'CHAT_INPUT').length;
    
        table.push([
            colors.white('Commands'),
            colors.green(`✓ Loaded (${totalCommands})`),
            colors.blue(`Slash: ${slashCommands} | Context: ${contextMenuCommands}`)
        ]);
    
        table.push([{ colSpan: 3, content: colors.blue('╠═══════════ COMMAND LIST ═══════════╣'), hAlign: 'center' }]);
    
        organizedCommands.forEach(({ folder, file, command, type }) => {
            const commandType = type === ApplicationCommandType.User ? 'User Context' :
                              type === ApplicationCommandType.Message ? 'Message Context' : 'Slash';
            table.push([
                colors.red(folder),
                colors.green(command),
                colors.white(`${file} (${commandType})`)
            ]);
        });
    
        table.push([{ colSpan: 3, content: colors.blue('╚═════════════════════════════════════╝'), hAlign: 'center' }]);
    
        console.clear();
        console.log(table.toString());
    };
    
    await loadCommands();

    if (client && typeof client === 'object') {
        client.commands = commands;
    }

    const watcher = chokidar.watch([
        path.join(__dirname, '../slashCommands'),
        path.join(__dirname, '../context')
    ], {
        ignored: /(^|[\/\\])\../,
        persistent: true
    });

    watcher
        .on('add', path => loadCommands())
        .on('change', path => loadCommands())
        .on('unlink', path => loadCommands());

    return commands;
};
