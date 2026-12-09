// Mini program entry. Registered name stays complete in search and copy (see AGENTS.md).
export const MINIPROGRAM_NAME = '奥尔森迪语境助手'

// WeChat URL Link (https://wxaurl.cn/...) or plain URL Scheme (weixin://dl/business/?...).
// Empty: no "open" button, the copy-name entry remains. URL Links expire; replace before they do.
export const MINIPROGRAM_LINK = ''

// Drop the mini program code at src/assets/miniprogram-code.png (PNG, 480×480 or larger) to show it.
const codes = import.meta.glob<string>('../assets/miniprogram-code.png', {
  eager: true,
  query: '?url',
  import: 'default',
})
export const MINIPROGRAM_CODE: string | undefined = Object.values(codes)[0]

// H5 web version. Empty: the entry shows 敬请期待 and is not clickable. Set the URL once H5 is live.
export const H5_LINK = ''

// Web-ready promo films; regenerate with scripts/promo-web.sh when the cut changes.
// Wide screens get the landscape cut, phones and portrait screens the vertical one.
export const PROMO = {
  wideQuery: '(min-width: 861px) and (min-aspect-ratio: 1/1)',
  wide: { src: '/media/contexta-film-wide.mp4', poster: '/media/contexta-film-wide.jpg' },
  tall: { src: '/media/contexta-film-tall.mp4', poster: '/media/contexta-film-tall.jpg' },
}

export const STUDIO_ADMIN_URL = 'https://admin.mycontexta.com/dashboard'
