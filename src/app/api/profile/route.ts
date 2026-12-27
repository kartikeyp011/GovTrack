import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";

const optStr = (max = 500) =>
  z
    .string()
    .max(max)
    .nullish()
    .transform((v) => {
      if (v == null) return null;
      const t = v.trim();
      return t.length > 0 ? t : null;
    });

const profileInputSchema = z.object({
  fullName: optStr(200),
  fatherName: optStr(200),
  motherName: optStr(200),
  dateOfBirth: optStr(100),
  gender: optStr(50),
  category: optStr(100),
  nationality: optStr(100),
  maritalStatus: optStr(50),
  email: optStr(200),
  phone: optStr(50),
  alternatePhone: optStr(50),
  aadharNumber: optStr(50),
  panNumber: optStr(50),
  passportNumber: optStr(50),
  drivingLicenseNumber: optStr(100),
  permanentAddress: optStr(1000),
  correspondenceAddress: optStr(1000),
  district: optStr(150),
  state: optStr(150),
  pincode: optStr(20),
  class10Board: optStr(200),
  class10School: optStr(250),
  class10Year: optStr(20),
  class10Percentage: optStr(50),
  class10RollNumber: optStr(100),
  class12Board: optStr(200),
  class12School: optStr(250),
  class12Year: optStr(20),
  class12Percentage: optStr(50),
  class12RollNumber: optStr(100),
  gradDegree: optStr(200),
  gradBranch: optStr(200),
  gradUniversity: optStr(250),
  gradYear: optStr(20),
  gradPercentage: optStr(50),
  postGradDetails: optStr(1000),
  skills: optStr(1000),
  experience: optStr(2000),
  bankAccountHolder: optStr(200),
  bankName: optStr(200),
  bankAccountNumber: optStr(100),
  bankIfsc: optStr(50),
  notes: optStr(3000),
});

export async function GET() {
  try {
    const profile = await prisma.userProfile.upsert({
      where: { id: "singleton" },
      update: {},
      create: { id: "singleton" },
    });
    return NextResponse.json({ profile });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = profileInputSchema.parse(body);
    const profile = await prisma.userProfile.upsert({
      where: { id: "singleton" },
      update: parsed,
      create: { id: "singleton", ...parsed },
    });
    return NextResponse.json({ profile });
  } catch (error) {
    return toErrorResponse(error);
  }
}
