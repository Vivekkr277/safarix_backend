import GuideUnavailability  from "../Models/ApiModel/GuideUnavailability_Model.js";
import CareerGuides from '../Models/ApiModel/CareerGuideModel.js'; // adjust path if needed

export const guidelogin = async(req, res) => {
    res.send('hello guide you are login succefully');
}

export const markGuideUnavailable = async (req, res) => {
    try {
        const { guideId, startDate, endDate, reason } = req.body;

        const missingFields = [];
        if (!guideId) missingFields.push("guideId");
        if (!startDate) missingFields.push("startDate");
        if (!endDate) missingFields.push("endDate");

        if (missingFields.length > 0) {
            req.flash('error', `Missing fields: ${missingFields.join(", ")}`);
            return res.redirect('/guide/unavailable');
        }

        await GuideUnavailability.create({
            guideId,
            startDate,
            endDate,
            reason,
        });

        req.flash('success', 'Guide marked as unavailable.');
        res.redirect('/guide/unavailable');

    } catch (error) {
        console.error("Error marking guide unavailable:", error);
        req.flash('error', 'Internal Server Error');
        res.redirect('/guide/unavailable');
    }
};


// export const markGuideAvailable = async (req, res) => {
//     try {
//         const { guideId } = req.body;

//         // validate input
//         if (!guideId) {
//             req.flash('error', 'Missing field: guideId');3
//             return res.redirect('/guide/list');
//         }

//         // update guide availability to true
//         const updatedGuide = await guideId.update(
//             { availability: true },
//             { where: { guideId: guideId }}
//         );

//         if (updatedGuide[0] === 0) {
//             req.flash('error', 'Guide not found or already available.');
//             return res.redirect('/guide/list');
//         }

//         // flash message $ redirect
//         req
//     }
// }


export const addCareerGuide = async (req, res) => {
    try {
        const {
            fullName,
            gender,
            emailAddress,
            phoneNumber,
            idProofType,
            idProofNumber,
            address,
            city,
            state,
            country,
            additionalInfo,
            groupSizesManaged,
            professionalSummary,
            typesOfTours,
            destinationsGuided,
            preferredLocations,
            communicationRating,
            problemSolvingRating,
            historyCultureRating,
            navigationRating,
            reference1,
            reference2,
            availability,
            certifications,
            education,
            languageProficiency,
            workExperience,
            otherTourType
        } = req.body;

        const profileImage = req.file?.filename;

        // Convert to JSON if frontend sends stringified JSON
        const parseJSON = (field) => {
            if (!field) return [];
            return typeof field === 'string' ? JSON.parse(field) : field;
        };

        const guideData = {
            fullName,
            gender,
            emailAddress,
            phoneNumber,
            idProofType,
            idProofNumber,
            address,
            city,
            state,
            country,
            additionalInfo,
            groupSizesManaged,
            professionalSummary,
            typesOfTours: parseJSON(typesOfTours),
            destinationsGuided: parseJSON(destinationsGuided),
            preferredLocations: parseJSON(preferredLocations),
            communicationRating,
            problemSolvingRating,
            historyCultureRating,
            navigationRating,
            reference1: parseJSON(reference1),
            reference2: parseJSON(reference2),
            availability: parseJSON(availability),
            certifications: parseJSON(certifications),
            education: parseJSON(education),
            languageProficiency: parseJSON(languageProficiency),
            workExperience: parseJSON(workExperience),
            otherTourType,
            profileImage,
        };

        // Save to DB here (pseudo example)
        const created = await CareerGuides.create(guideData);

        return res.status(201).json({
            message: 'Guide registered successfully',
            data: guideData
        });

    } catch (error) {
        console.error('Guide Upload Error:', error);
        return res.status(500).json({ error: error.message });
    }
};

export const rejectCareerGuide = async (req, res) => {
  try {
    const { id } = req.params;

    const guide = await CareerGuides.findOne({ where: { guideId: id } });

    if (!guide) {
      return res.status(404).json({ error: 'Career guide not found' });
    }

    await guide.update({ status: 'Rejected' });

    res.status(200).json({ message: 'Career guide rejected successfully' });
  } catch (error) {
    console.error('Reject Career Guide Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
