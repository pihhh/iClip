# iClip

[jinsb](https://github.com/34306/jinsb) 用的两个插件（iOS 27.0 – 27.2.1）：

- **键盘剪贴板图标**：键盘底部多一个图标，点一下打开 ClipLog 的拷贝记录，不用上滑。
- **自动允许粘贴**：自动点“允许粘贴”，弹窗不显示；其他弹窗不碰。

## 安装

1. 在 jinsb 的“源”里点“添加源”，填：

       https://raw.githubusercontent.com/pihhh/iClip/main/jinsb-plugins.json

2. 两个插件都点“获取”。
3. 在“插件”里打开 ClipLog，把“上滑打开”设为“在右边缘”（不要选“关闭”）。
4. 点“注入”，并让 jinsb 留在后台。

还没有在真机上测试过。ClipLog 会保存复制过的内容，可能包括密码，左滑可删除。

## 修改

源码在 `src/`。改完后用 jinsb 仓库里的工具重新打包：

    python3 tools/make_source.py <本仓库>/src --inline <本仓库>/jinsb-plugins.json

ClipLog 和 jinsb 的作者是 34306；这里没有包含它们的代码。
