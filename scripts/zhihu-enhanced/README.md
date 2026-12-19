# Zhihu Enhanced

[简体中文](README.zh-CN.md)

A Tampermonkey script for reading, browsing, and searching on desktop Zhihu. It covers recommendations, followed content, trending topics, search, questions, answers, and columns.

- Recommendations, followed content, trending topics, the Columns and Circles feeds, and search results use a centered column.
- Questions, answers, and articles use a centered reading column with larger type and consistent spacing for paragraphs, lists, quotes, and captions. The publication date appears near the author when available. A collapsible table of contents appears when an answer or article has at least three section headings. Article recommendations remain below the article.
- Appearance follows the system by default. Choose Light or Dark to set a fixed theme across Zhihu and Zhihu Columns, including code blocks, comments, and the script settings.
- Enable **Collapse content on blank clicks** in settings to collapse inline comments, expanded question descriptions, answers, and article previews by clicking the page margins. This option is off by default. Comments with an unsent draft and their parent cards stay open.
- AI Works, Zhida, Kanshan, and search result AI summaries are hidden along with common creation shortcuts. Regular search results and existing comments remain accessible.
- Clearly identified promotions are hidden. Regular videos, posts, and articles remain visible.
- The automatic sign-in prompt on public questions, answers, and articles closes before the first interaction. Zhihu handles sign-in that you initiate.
- Wrapped HTTP and HTTPS links in the page content open directly through the browser's usual link actions.

Open **Zhihu Enhanced settings** from the Tampermonkey menu to change the appearance or reading layout and manage your blocklists. Turning off the reading layout restores the original columns. Keywords match titles in recommendations, followed content, trending topics, and search. To block an author, use **Block author** on their profile or paste the profile link in settings. Author filtering uses the account identity when Zhihu exposes it, so some search cards may remain visible. You can still read an answer or article by opening its direct link.

When filters match search results, **Show blocked results** restores them for the current search. **Pause enhancements on this page** in the Tampermonkey menu restores the original page until you resume or navigate away.

## Local installation

Run `pnpm dev:zhihu-enhanced` and open the Vite address to install the development copy. For a standalone file, run `pnpm --filter @userscripts/zhihu-enhanced build` and import `dist/zhihu-enhanced.user.js` from this workspace in Tampermonkey.
