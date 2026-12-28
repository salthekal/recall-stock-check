"""Puts the logic and the test data into one page: docs/index.html"""
page = open("ui.html", encoding="utf-8").read()
for mark, name in (("/*CORE*/", "core.js"), ("/*DATA*/", "data.js")):
    page = page.replace(mark, open(name, encoding="utf-8").read())
open("docs/index.html", "w", encoding="utf-8").write(page)
