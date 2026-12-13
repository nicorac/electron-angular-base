# Electron + Angular Template

(based on this: <https://github.com/cchandurkar/electron-angular-template>)

This is a template for an Electron application with two browser windows:

- `control`: this is the main one, it contains all the application logic and management parts. It is shown on the main screen and used by the stage manager only.
- `public`: this window is the one to be shown to the audience; it is shown on a secondary screen and contains scores, questions, answers and any other information for the audience.

## Specifications

- Electron standalone application
- Angular 22
- VSCode debug configuration: Angular hot reload and Electron **manual** restart
- Fully-typed IPC+preload scripts
