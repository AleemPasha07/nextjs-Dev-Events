import { events } from "@/lib/constants";
import EventCard from "./components/EventCard";
import ExploreBtn from "./components/ExploreBtn";


const page = () => {
  return (
    <div>
      <section>
        <h1 className="text-center">
          The Hub For Every Dev <br /> Events You Cannot Miss
        </h1>
        <p className="text-center mt-5">
          Hackthons, Meetups, Conferences All in one Place
        </p>

        <ExploreBtn />

        <div className="mt-20 space-y-7">
          <h3>Featured Events</h3>

          <ul className="events">
            {events.map((event) => (
              <li key={event.title}>
                <EventCard {...event} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};

export default page;
