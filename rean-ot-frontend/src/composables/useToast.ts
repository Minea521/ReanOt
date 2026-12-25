import { reactive } from "vue";

const toastState = reactive({
  show: false,
  message: "",
  type: "success" as "success" | "error",
});

let timer: ReturnType<typeof setTimeout> | null = null;

export function useToast() {
  function triggerToast(message: string, type: "success" | "error" = "success", duration = 3000) {
    toastState.message = message;
    toastState.type = type;
    toastState.show = true;

    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      toastState.show = false;
    }, duration);
  }

  function hideToast() {
    toastState.show = false;
  }

  return {
    toastState,
    triggerToast,
    hideToast,
  };
}