#!/usr/bin/env node
import { runCli } from './program/index.js';

process.exitCode = await runCli(process.argv.slice(2));
