export const languages = [
    {value: 'en', label: 'English', short: 'EN'},
    {value: 'zh', label: '中文', short: '中文'},
    {value: 'es', label: 'Español', short: 'ES'},
]

export function supportedLanguage(code) {
    return languages.some(option => option.value === code)
}

export function preferredLanguage(saved) {
    return supportedLanguage(saved) ? saved : 'en'
}
