import { spawn } from 'node:child_process';
import path from 'node:path';

export function setupHotReload(app: Electron.App) {

  const paths = ['dist/main', '../shared/dist'];

  // Delay starting the watcher so this instance doesn't immediately re-trigger
  // on files still being written by the tsc compilation that spawned it
  setTimeout(() => {
    import('chokidar').then(chokidar => {
      const absPaths = paths.map(p => path.join(app.getAppPath(), p));
      let relaunchTimer: ReturnType<typeof setTimeout> | null = null;
      chokidar.watch(absPaths, { persistent: true }).on('change', changedPath => {
        console.debug(`File changed: ${changedPath}`);
        if (relaunchTimer) clearTimeout(relaunchTimer);
        relaunchTimer = setTimeout(() => {
          // spawn with stdio:'inherit' keeps the terminal stdout/stderr connected
          // across restarts — unlike app.relaunch() which breaks the terminal pipe
          const child = spawn(process.execPath, process.argv.slice(1), {
            stdio: 'inherit'
          });
          child.unref();
          app.exit(0);
        }, 500);
      });
    });
  }, 1500);

}
