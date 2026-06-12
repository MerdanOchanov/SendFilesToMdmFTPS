const fs = require('fs');
const { execFile } = require('child_process');
const axios = require('axios');
const path = require('path');
const FormData = require('form-data');

loadEnvFile(path.join(__dirname, '.env'));

const config = {
    reportsDir: getEnv('REPORTS_DIR', 'C:/Reports/MdmUpload'),
    logFile: getEnv('LOG_FILE', 'C:/Reports/MdmUpload/logs.txt'),
    healthcheckUrl: getRequiredEnv('MDM_HEALTHCHECK_URL'),
    uploadUrl: getRequiredEnv('MDM_UPLOAD_URL'),
    uploadLogin: getRequiredEnv('MDM_UPLOAD_LOGIN'),
    uploadPassword: getRequiredEnv('MDM_UPLOAD_PASSWORD'),
    xlsmWaitMs: getIntEnv('XLSM_WAIT_MS', 5000),
    pingIntervalMs: getIntEnv('PING_INTERVAL_MS', 5000),
    pingMaxAttempts: getIntEnv('PING_MAX_ATTEMPTS', 120)
};

function loadEnvFile(filePath) {
    if (!fs.existsSync(filePath)) {
        return;
    }

    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) {
            continue;
        }

        const separatorIndex = trimmed.indexOf('=');
        if (separatorIndex === -1) {
            continue;
        }

        const key = trimmed.slice(0, separatorIndex).trim();
        const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');
        if (key && process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

function getEnv(name, defaultValue) {
    return process.env[name] || defaultValue;
}

function getRequiredEnv(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

function getIntEnv(name, defaultValue) {
    const value = process.env[name];
    if (!value) {
        return defaultValue;
    }

    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
        throw new Error(`Environment variable ${name} must be a positive integer`);
    }
    return parsed;
}

function ensureLogDirectory() {
    fs.mkdirSync(path.dirname(config.logFile), { recursive: true });
}

function log(message) {
    const timestamp = new Date().toISOString();
    ensureLogDirectory();
    fs.appendFileSync(config.logFile, `${timestamp} - ${message}\r\n`);
    console.log(`${timestamp} - ${message}`);
}

function openXLSM(file) {
    return new Promise((resolve, reject) => {
        execFile('cmd.exe', ['/c', 'start', '', file], (error) => {
            if (error) {
                log(`Error opening file ${file}: ${error.message}`);
                reject(error);
                return;
            }

            log(`File ${file} opened`);
            resolve();
        });
    });
}

async function waitForMdm() {
    for (let attempt = 1; attempt <= config.pingMaxAttempts; attempt++) {
        try {
            await axios.get(config.healthcheckUrl);
            log('MDM healthcheck successful');
            return;
        } catch (error) {
            log(`MDM healthcheck attempt ${attempt}: ${error.message}`);
            await delay(config.pingIntervalMs);
        }
    }

    throw new Error(`MDM healthcheck failed after ${config.pingMaxAttempts} attempts`);
}

async function sendCSV(file) {
    await waitForMdm();

    const fileName = path.basename(file, '.csv');
    const fileStream = fs.createReadStream(file);
    const data = new FormData();

    data.append('ufile', fileStream, { filename: fileName });
    data.append('__login', config.uploadLogin);
    data.append('__password', config.uploadPassword);

    const response = await axios.post(config.uploadUrl, data, {
        headers: data.getHeaders()
    });

    log(`File ${file} sent: ${response.status}`);
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
    try {
        log('Script started');

        if (!fs.existsSync(config.reportsDir)) {
            throw new Error(`Reports directory does not exist: ${config.reportsDir}`);
        }

        const files = fs.readdirSync(config.reportsDir);

        for (const file of files.filter(f => f.toLowerCase().endsWith('.xlsm'))) {
            await openXLSM(path.join(config.reportsDir, file));
            await delay(config.xlsmWaitMs);
        }

        for (const file of files.filter(f => f.toLowerCase().endsWith('.csv'))) {
            try {
                await sendCSV(path.join(config.reportsDir, file));
            } catch (error) {
                log(`Error sending file ${file}: ${error.message}`);
            }
        }

        log('Script completed');
    } catch (error) {
        log(`Main function error: ${error.message}`);
        process.exitCode = 1;
    }
}

main();
