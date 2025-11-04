"use client"

import Image from "next/image"

const ExploreBtn = () => {
  return (
    <button type="button" id="explore-btn" className="mt-7 mx-auto" onClick={() => alert('Explore button clicked!')}>
      <a href="#events">
        Explore Button
        <Image src="/icons/arrow-down.svg" alt="down arrow" width={24} height={24} />
      </a>
    </button>
  )
}

export default ExploreBtn
