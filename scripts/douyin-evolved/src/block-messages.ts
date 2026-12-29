import type { Translations } from "@userscripts/core/i18n"
import type { BlockStatus } from "./block-service"

type BlockMessages = {
  block: string
  busy: string
  blocked: string
  disabled: (name: string) => string
  noProfile: string
  heading: (name: string) => string
  explanation: string
  confirm: string
  cancel: string
  notices: Record<BlockStatus, (name: string, reason?: string) => string>
}

export const blockMessages: Translations<BlockMessages> = {
  en: {
    block: "Block",
    busy: "Blocking",
    blocked: "Blocked",
    disabled: (name) => `You follow @${name}. Unfollow them first to block them.`,
    noProfile: "Could not verify the author's profile. Please try again later.",
    heading: (name) => `Block @${name}?`,
    explanation:
      "This author will no longer be able to find you in search or send you direct messages.",
    confirm: "Confirm block",
    cancel: "Cancel",
    notices: {
      invalidIdentity: () => "Could not verify the author’s identity. Block canceled.",
      alreadyBlocked: (name) => `@${name} is already blocked.`,
      changed: () => "Block canceled because the author changed or quick blocking was turned off.",
      following: (name) => `You follow @${name}. Block canceled.`,
      unknownFollowStatus: (name) =>
        `Could not verify whether you follow @${name}. Block canceled.`,
      success: (name) => `Blocked @${name}.`,
      failed: (_, reason) =>
        reason
          ? `Block failed. ${reason}`
          : "Block failed. Check that you are signed in to Douyin and try again.",
      profileFailed: () =>
        "Could not load the profile. Check your connection and sign in to Douyin.",
      unconfirmed: () => "Could not confirm the result. Check your block list on Douyin.",
    },
  },
  "zh-CN": {
    block: "拉黑",
    busy: "拉黑中",
    blocked: "已拉黑",
    disabled: (name) => `已关注 @${name}，无法拉黑`,
    noProfile: "暂时无法核对作者主页，请稍后重试。",
    heading: (name) => `确认拉黑「${name}」？`,
    explanation: "拉黑后，对方将无法搜索到你，也不能给你发私信。",
    confirm: "确认拉黑",
    cancel: "取消",
    notices: {
      invalidIdentity: () => "无法核对作者身份，已取消拉黑。",
      alreadyBlocked: (name) => `@${name} 已在黑名单中。`,
      changed: () => "当前作者已变化或功能已关闭，已取消拉黑。",
      following: (name) => `已关注 @${name}，已取消拉黑。`,
      unknownFollowStatus: (name) => `无法核实你是否关注了 @${name}，已取消拉黑。`,
      success: (name) => `已拉黑 @${name}`,
      failed: (_, reason) =>
        reason ? `拉黑未完成，${reason}` : "拉黑未完成，请检查抖音登录状态后重试。",
      profileFailed: () => "获取作者信息失败，请检查网络和登录状态。",
      unconfirmed: () => "无法确认拉黑结果，请在抖音黑名单中核对。",
    },
  },
}
