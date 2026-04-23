import { NextResponse } from "next/server";
import { runMonteCarlo } from "@/lib/simulation/engine";
import { SimulationScenario } from "@/lib/models";

export async function POST(req: Request) {
  try {
    const { scenario, lang }: { scenario: SimulationScenario, lang: any } = await req.json();
    
    // Basic validation
    if (!scenario || !scenario.track || !scenario.car || !scenario.driver || !scenario.startingTire) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const metrics = runMonteCarlo(scenario, 1000, lang || "en");

    return NextResponse.json(metrics);
  } catch (error) {
    console.error("Simulation Error:", error);
    return NextResponse.json({ error: "Simulation failed" }, { status: 500 });
  }
}
