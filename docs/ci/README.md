# 可选：GitHub Actions 自动构建

`build.yml` 会构建三个平台并在推送 `v*` tag 时自动创建 Release。

GitHub 规定：通过 API / git push 写入 `.github/workflows/**` 的凭据必须带 `workflow` 权限。
本仓库当前的 token 没有该权限，所以这个工作流没有自动启用。两种启用方式：

1. **网页端**（最简单）：在仓库页面 *Add file → Create new file*，文件名填
   `.github/workflows/build.yml`，把本目录 `build.yml` 的内容粘贴进去并提交。
2. **命令行**：给 token 勾上 `workflow` 权限后

   ```bash
   mkdir -p .github/workflows
   cp docs/ci/build.yml .github/workflows/build.yml
   git add .github/workflows/build.yml
   git commit -m "ci: enable build workflow"
   git push
   ```

启用后，打 tag 即自动发版：

```bash
git tag v1.0.1 && git push origin v1.0.1
```

不启用也没关系：`tools/release.ps1` 在本地完成同样的构建并调用 GitHub API 发版。
