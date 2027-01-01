# iClip

[jinsb](https://github.com/34306/jinsb) 的插件源（iOS 27.0 – 27.2.1），里面有一个插件：

**键盘剪贴板（ClipKey）**：键盘弹出后，最底部的空白条里多一个按钮，点一下打开剪贴板历史，不用上滑手势。

- 保存复制过的文字和图片，点条目直接粘贴，左滑收藏或删除
- 按钮的左右位置、高度和图标大小可以调
- 锁屏时不显示
- 自带历史记录和列表，不需要打开 ClipLog

## 安装

1. 在 jinsb 的“源”里添加：

       https://raw.githubusercontent.com/pihhh/iClip/main/jinsb-plugins.json

2. 获取“键盘剪贴板”。装过 1.x 的直接更新。
3. 关掉 jinsb 自带的 ClipLog，否则两个插件会各存一份。
4. 确认“日志”页齿轮里的“Stay without jinsb”是打开的（默认打开），然后点“注入”。

## 注意

- 2.0 还没有在真机上测试过。
- 复制的密码也会被保存，除非 App 做了标记。记录只存在本机。
- 每次复制都弹“允许粘贴”的话，打开设置里的“只在打开列表时保存”。
- 横屏不显示。iPad、iPhone SE 这类键盘底部没有空白条的机型默认不显示，可以在设置里强制显示，再把按钮调高，以免挡住按键。

## 修改

源码在 `src/`，改完运行 `node build.js` 重新生成 `jinsb-plugins.json`。发新版时记得改 `package.json` 里的 `version`。

## 来源

历史记录、列表和粘贴部分改自 34306 的 [ClipLog](https://github.com/34306/jinsb/tree/main/tweak_sources/ClipLog)，按钮部分是新写的。
