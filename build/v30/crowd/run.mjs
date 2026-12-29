import fs from 'fs';import {pg,done} from './srv.mjs';for(const f of process.argv.slice(2))console.log(await pg.evaluate(fs.readFileSync(f,'utf8')));await done();
