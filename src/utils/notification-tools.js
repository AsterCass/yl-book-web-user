import {ref} from 'vue'
import {useGlobalStateStore} from '@/utils/global-state'
import {i18n} from '@/i18n'

const t = i18n.global.t
export const notifications = ref([])
let nextId = 0

function showMessage(type, message, time = 3000) {
    const id = ++nextId
    notifications.value.push({id, type, message})
    setTimeout(() => {
        notifications.value = notifications.value.filter(item => item.id !== id)
    }, time)
}

export const notifyTopNegative = (msg, time) => showMessage('negative', msg, time)
export const notifyTopInfo = (msg, time) => showMessage('info', msg, time)
export const notifyTopPositive = (msg, time) => showMessage('positive', msg, time)
export const notifyTopWarning = (msg, time) => showMessage('warning', msg, time)

export function browserNotificationCheck() {
    const globalState = useGlobalStateStore();
    if (!globalState.allowBrowserNotification) {
        return
    }
    if (!("Notification" in window)) {
        notifyTopWarning(t('main_chat_new_message_browser_error'))
        return
    }
    if (Notification.permission !== "granted") {
        Notification.requestPermission().then(permission => {
            if (permission !== "granted") {
                notifyTopWarning(t('main_chat_new_message_auto_error'))
            }
        });
    }
}

export function browserNotification(title, body) {
    const globalState = useGlobalStateStore();
    if (!globalState.allowBrowserNotification) {
        return
    }
    if (Notification.permission !== "granted") {
        notifyTopWarning(t('main_chat_new_message_auto_error_2'))
        return
    }

    const notification = new Notification(title, {
        body: body,
    });
    notification.onclick = () => {
        window.focus();
    };
    notification.onclose = () => {

    };
}
