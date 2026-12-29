import SectionHeader from "@/app/register/general/components/SectionHeader";
import type { TravelBooking } from "@/util/types";
import { Box, Stack } from "@mui/material";
import BookingUpload from "../components/BookingUpload";
import Notice from "../components/Notice";

type TravelProps = {
    deadline: string | null;
    bookings: TravelBooking[];
    onBookingsChange: (bookings: TravelBooking[]) => void;
    onBookingPendingChange: (pending: boolean) => void;
    bookingError?: string;
};

const Travel = ({
    deadline,
    bookings,
    onBookingsChange,
    onBookingPendingChange,
    bookingError
}: TravelProps) => (
    <Box sx={{ px: { xs: 3, md: 6 }, width: "100%" }}>
        <SectionHeader
            title="TRAVEL"
            description="Upload your travel bookings, if you have any."
        />
        <Stack spacing={4}>
            <Notice>
                <b>You&apos;re not confirmed yet.</b> Submit this page
                {deadline && ` by ${deadline}`} to keep your spot.
            </Notice>
            <Notice>
                <Box
                    component="ul"
                    sx={{
                        m: 0,
                        pl: 3,
                        "& li + li": { mt: 1 }
                    }}
                >
                    <li>
                        If your travel requires a booking (flight, train or
                        bus), <b>you must submit it with this RSVP</b>.
                        Otherwise, you won&apos;t be reimbursed.
                    </li>
                    <li>
                        If you make any changes to your travel plans, you
                        forfeit your reimbursement.
                    </li>
                    <li>
                        If you&apos;re driving (we reimburse gas) or don&apos;t
                        need a booking, you can skip the upload and confirm your
                        RSVP.
                    </li>
                </Box>
            </Notice>
            <BookingUpload
                bookings={bookings}
                onChange={onBookingsChange}
                onPendingChange={onBookingPendingChange}
                error={bookingError}
            />
        </Stack>
    </Box>
);

export default Travel;
