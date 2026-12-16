#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { startMcpServer } from './server/index';

const { values } = parseArgs({ options: { config: { type: 'string' } } });

await startMcpServer({ cwd: process.cwd(), ...(values.config ? { configPath: values.config } : {}) });
