#!/usr/bin/env node
import { runCli } from './program/index';

process.exitCode = await runCli(process.argv.slice(2));
