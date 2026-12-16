/**
 * Type of application window
 */
export const AppWindowType = {
  control: 'control', // the main application window, used to manage the application
  public: 'public'    // the window shown to the audience
} as const;

export type AppWindowType = (typeof AppWindowType)[keyof typeof AppWindowType];
