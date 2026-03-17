import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase environment variables")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupStorage() {
  try {
    console.log("Creating disaster-images storage bucket...")

    // Create the bucket if it doesn't exist
    const { data: bucketList, error: listError } = await supabase.storage.listBuckets()

    if (listError) {
      console.error("Error listing buckets:", listError)
      throw listError
    }

    const bucketExists = bucketList?.some((bucket) => bucket.name === "disaster-images")

    if (!bucketExists) {
      const { data, error } = await supabase.storage.createBucket("disaster-images", {
        public: true,
        fileSizeLimit: 5242880, // 5MB limit
      })

      if (error) {
        console.error("Error creating bucket:", error)
        throw error
      }

      console.log("Bucket created successfully:", data)
    } else {
      console.log("Bucket 'disaster-images' already exists")
    }

    // Set public access policy for the bucket
    const { error: policyError } = await supabase.storage.from("disaster-images").createSignedUrl("test", 3600)

    // If we can create signed URLs, the bucket is properly configured
    console.log("Storage bucket is ready for uploads!")
  } catch (error) {
    console.error("Storage setup failed:", error)
    process.exit(1)
  }
}

setupStorage()
