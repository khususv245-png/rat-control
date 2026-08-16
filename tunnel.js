const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const outputFile = path.join(__dirname, 'pinggy_url.txt');
fs.writeFileSync(outputFile, '');

const sshPath = 'C:\\Windows\\System32\\OpenSSH\\ssh.exe';
const ssh = spawn(sshPath, [
    '-o', 'StrictHostKeyChecking=no',
    '-p', '443',
    '-R0:localhost:3000',
    'a.pinggy.io',
    'b'
]);

ssh.stdout.on('data', (data) => {
    const text = data.toString();
    fs.appendFileSync(outputFile, text);
    console.log(text);
});

ssh.stderr.on('data', (data) => {
    const text = data.toString();
    fs.appendFileSync(outputFile, text);
    console.log(text);
});
