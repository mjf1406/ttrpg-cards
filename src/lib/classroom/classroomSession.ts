import type { AppUpdateStatus } from "../../../shared/appUpdate";
import type { ClassroomSession } from "../../../shared/classroomSession";

export type { AppUpdateStatus } from "../../../shared/appUpdate";
export type { ClassroomSession } from "../../../shared/classroomSession";

declare global {
  interface Window {
    classroom?: {
      getSession: () => Promise<ClassroomSession>;
      onSession: (listener: (session: ClassroomSession) => void) => () => void;
      getUpdateStatus: () => Promise<AppUpdateStatus>;
      onUpdate: (listener: (status: AppUpdateStatus) => void) => () => void;
      checkForUpdates: () => Promise<void>;
      quitAndInstall: () => Promise<void>;
    };
  }
}

export function isElectronClassroom(): boolean {
  return typeof window !== "undefined" && typeof window.classroom?.getSession === "function";
}
