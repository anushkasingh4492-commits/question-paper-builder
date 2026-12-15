import { requireUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    if (!(await requireUser("admin"))) return Response.json({ success: false, message: "Administrator access required." }, { status: 403 });
    const body = await req.json();

    console.log("Dataset received:", body);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Dataset uploaded successfully",
      }),
      {
        status: 200,
        headers: {
          "content-type": "application/json",
        },
      }
    );
  } catch (e) {
    console.error(e);

    return new Response(JSON.stringify({ success: false }), {
      status: 500,
      headers: {
        "content-type": "application/json",
      },
    });
  }
}
