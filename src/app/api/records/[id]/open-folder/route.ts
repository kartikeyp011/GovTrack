import { spawn } from "node:child_process";
import { NextResponse } from "next/server";
import { RecordCategory } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";
import { ensureRecordFolder } from "@/lib/folders";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await prisma.recruitmentRecord.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundError(`Record "${id}" not found`);
    }

    const folderPath = await ensureRecordFolder(record);

    if (
      record.folderPath !== folderPath &&
      record.category !== RecordCategory.REJECTED_POSTS
    ) {
      await prisma.recruitmentRecord.update({
        where: { id: record.id },
        data: { folderPath },
      });
    }

    if (process.platform === "win32") {
      // 1. Always launch Explorer directly so opening the folder is instant & guaranteed.
      const explorer = spawn("explorer.exe", [folderPath], {
        detached: true,
        stdio: "ignore",
      });
      explorer.unref();

      // 2. Best-effort: bring the opened Explorer window to the foreground.
      const focusScript = [
        "$ErrorActionPreference = 'SilentlyContinue'",
        "$target = $env:GOVTRACK_OPEN_FOLDER.TrimEnd('\\')",
        "$wshell = New-Object -ComObject WScript.Shell",
        "$shell = New-Object -ComObject Shell.Application",
        "for ($i = 0; $i -lt 15; $i++) {",
        "  Start-Sleep -Milliseconds 150",
        "  foreach ($w in $shell.Windows()) {",
        "    $p = $w.Document.Folder.Self.Path",
        "    if ($p -and $p.TrimEnd('\\') -ieq $target) {",
        "      $wshell.AppActivate($w.LocationName) | Out-Null",
        "      exit 0",
        "    }",
        "  }",
        "}",
      ].join("\n");
      const encoded = Buffer.from(focusScript, "utf16le").toString("base64");

      const focuser = spawn(
        "powershell.exe",
        ["-NoProfile", "-WindowStyle", "Hidden", "-EncodedCommand", encoded],
        {
          detached: true,
          stdio: "ignore",
          env: {
            ...process.env,
            GOVTRACK_OPEN_FOLDER: folderPath,
          },
        }
      );
      focuser.unref();
    }

    return NextResponse.json({ ok: true, folderPath });
  } catch (error) {
    return toErrorResponse(error);
  }
}
